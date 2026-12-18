"""Unit tests for the keyed hashing of personal values."""

from src.utils.pseudonym import pseudonymize

_IP = "203.0.113.7"


def test_pseudonymize_is_stable_within_a_period() -> None:
    # Act
    first = pseudonymize(_IP, "900", "secret")
    second = pseudonymize(_IP, "900", "secret")

    # Assert
    assert first == second


def test_pseudonymize_hides_the_value() -> None:
    # Act
    code = pseudonymize(_IP, "900", "secret")

    # Assert
    assert _IP not in code
    assert len(code) == 32


def test_pseudonymize_depends_on_value_period_and_secret() -> None:
    # Act
    codes = {
        pseudonymize(_IP, "900", "secret"),
        pseudonymize("203.0.113.8", "900", "secret"),
        pseudonymize(_IP, "1800", "secret"),
        pseudonymize(_IP, "900", "other"),
    }

    # Assert
    assert len(codes) == 4
