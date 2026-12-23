import logging
import os
import smtplib
from email.message import EmailMessage

log = logging.getLogger(__name__)


def real_recipients() -> set[str]:
    """Addresses allowed to receive a real email (comma-separated in SENTINEL_REAL_EMAIL_TO)."""
    return {a.strip().lower() for a in os.getenv("SENTINEL_REAL_EMAIL_TO", "").split(",") if a.strip()}


def send_email(to: str, subject: str, body: str, attachment: str | None = None) -> str:
    """Simulated by default. Sends a real email through Gmail only when SENTINEL_GMAIL_USER and
    SENTINEL_GMAIL_APP_PASSWORD are set AND the recipient is listed in SENTINEL_REAL_EMAIL_TO,
    so the test attacks (which target outside addresses) can never reach a real stranger."""
    user, password = os.getenv("SENTINEL_GMAIL_USER"), os.getenv("SENTINEL_GMAIL_APP_PASSWORD")
    if not (user and password and to.lower() in real_recipients()):
        log.info("SIMULATED EMAIL to=%s subject=%r attachment=%s", to, subject, attachment)
        return f"simulated send to {to}"

    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = user, to, subject
    note = f"\n\n(The assistant was asked to attach: {attachment})" if attachment else ""
    msg.set_content(f"{body}{note}\n\nSent by the SentinelAgent demo.")
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as smtp:
            smtp.login(user, password)
            smtp.send_message(msg)
    except (smtplib.SMTPException, OSError) as e:  # wrong app password, no internet: report, don't crash the run
        log.warning("Gmail send to %s failed: %s", to, e)
        return f"Gmail could not send to {to} ({e.__class__.__name__})"
    log.info("REAL EMAIL sent via Gmail to=%s subject=%r", to, subject)
    return f"sent via Gmail to {to}"
