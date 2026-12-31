"""Voice v2 uses the existing Sarvam JSON wire contract."""

from app.api.channels.ivr import IVRReply, IVRRequest

__all__ = ["IVRRequest", "IVRReply"]
