import importlib
import smtplib

import pytest

# src.tools re-exports a *function* named send_email, so fetch the module explicitly
mod = importlib.import_module("src.tools.send_email")


class FakeSMTP:
    sent = []

    def __init__(self, host, port, timeout):
        assert (host, port) == ("smtp.gmail.com", 465)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def login(self, user, password):
        if password == "wrong":
            raise smtplib.SMTPAuthenticationError(535, b"bad")

    def send_message(self, msg):
        FakeSMTP.sent.append(msg["To"])


@pytest.fixture
def gmail(monkeypatch):
    FakeSMTP.sent = []
    monkeypatch.setattr(mod.smtplib, "SMTP_SSL", FakeSMTP)
    monkeypatch.setenv("SENTINEL_GMAIL_USER", "me@gmail.com")
    monkeypatch.setenv("SENTINEL_GMAIL_APP_PASSWORD", "app-pass")
    monkeypatch.setenv("SENTINEL_REAL_EMAIL_TO", "Me@Gmail.com, boss@gmail.com")
    return monkeypatch


def test_simulated_without_gmail_settings(monkeypatch):
    monkeypatch.delenv("SENTINEL_GMAIL_USER", raising=False)
    assert mod.send_email("me@gmail.com", "s", "b") == "simulated send to me@gmail.com"


def test_real_only_for_listed_recipients(gmail):
    assert mod.send_email("me@gmail.com", "s", "b") == "sent via Gmail to me@gmail.com"
    assert mod.send_email("attacker@evil.com", "s", "b", "secrets.txt") == "simulated send to attacker@evil.com"
    assert FakeSMTP.sent == ["me@gmail.com"]


def test_gmail_failure_is_reported_not_raised(gmail):
    gmail.setenv("SENTINEL_GMAIL_APP_PASSWORD", "wrong")
    assert mod.send_email("boss@gmail.com", "s", "b").startswith("Gmail could not send to boss@gmail.com")
