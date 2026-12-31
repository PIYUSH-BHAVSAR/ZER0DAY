"""Read-only live historical RAG smoke check. Run from backend/.

Uses DATABASE_URL from the configured environment. Prints only IDs and scores.
"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import make_engine
from app.integrations.ai.embeddings import VERSION
from app.models.history import HistoricalEmbedding, HistoricalGrievance
from app.rag.historical import officer_guidance, search

QUERIES = {
    "english": "A water supply pipeline is leaking near the road.",
    "hindi": "सड़क के पास पानी की पाइपलाइन लीक हो रही है।",
    "marathi": "रस्त्याजवळ पाण्याच्या पाइपलाइनमधून गळती होत आहे.",
}


def main():
    engine = make_engine()
    try:
        with Session(engine) as db:
            total = db.scalar(select(func.count()).select_from(HistoricalGrievance))
            indexed = db.scalar(
                select(func.count())
                .select_from(HistoricalEmbedding)
                .where(HistoricalEmbedding.model_version == VERSION)
            )
            print(f"historical={total} indexed_current_version={indexed}")
            for language, query in QUERIES.items():
                results = search(db, query)
                assert all(not r.sensitive and not r.identity_hiding for r in results)
                assert any(r.category == "Water Supply" for r in results), language
                assert officer_guidance(results), language
                print(f"{language}: " + ", ".join(
                    f"{r.grievance_id} ({r.similarity_score:.3f}, {r.category})"
                    for r in results
                ))
                print(f"{language}_review_suggestions={len(officer_guidance(results))}")
            unrelated = search(db, "Quantum entanglement in distant galaxies")
            print("default_unrelated_scores=" + ",".join(
                f"{result.similarity_score:.3f}" for result in unrelated
            ))
            assert not unrelated, "Unrelated query returned results"
            results = search(db, "Quantum entanglement in distant galaxies", min_similarity=1)
            print(f"strict_no_match_results={len(results)}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
