"""Anonymous projections only. Area and category must be pre-approved display labels."""

from typing import Literal

from pydantic import NonNegativeInt

from .common import Contract, Result, Text, Timestamp


class PublicIssue(Contract):
    area: Text
    category: Text
    department: Text
    status: Literal["OPEN", "IN_PROGRESS", "RESOLVED"]
    elapsed_days: NonNegativeInt


class PublicStats(Result):
    as_of: Timestamp
    visible_issues: NonNegativeInt
    resolved_issues: NonNegativeInt
    synthetic: bool
