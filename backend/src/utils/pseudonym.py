"""Keyed hashing of values that must not be stored in clear text."""

import hashlib
import hmac

_PURPOSE = "rate-limit"
_HEX_LENGTH = 32


def pseudonymize(value: str, period: str, secret: str) -> str:
    """Replace a value with a code that only the secret can link back to it.

    A plain hash would not protect an IP address: there are few enough of
    them to hash each one and compare. With HMAC that takes the secret,
    which never leaves the function's configuration. ``period`` is hashed
    too, so the same value gets an unrelated code in every period and its
    activity cannot be followed over time.

    Parameters
    ----------
    value : str
        Personal value to hide, e.g. a client network.
    period : str
        Time window the code is valid for.
    secret : str
        HMAC key. Empty only in local runs, where nothing is personal.

    Returns
    -------
    str
        Hexadecimal code of 32 characters (128 bits).
    """
    message = f"{_PURPOSE}|{period}|{value}".encode()
    digest = hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()
    return digest[:_HEX_LENGTH]
