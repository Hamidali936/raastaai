from datetime import datetime
from typing import Annotated

from pydantic import PlainSerializer

# Serialises naive-UTC datetimes with a trailing "Z" so browsers parse them as UTC.
UTCDateTime = Annotated[
    datetime,
    PlainSerializer(lambda d: d.isoformat(timespec="seconds") + "Z", return_type=str),
]
