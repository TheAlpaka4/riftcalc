"""Decodes Piltover Archive deck codes (versions 1 to 6) into card codes."""
import base64

SETS = {0: "OGN", 1: "OGS", 2: "ARC", 3: "SFD", 4: "UNL", 5: "VEN", 6: "RAD", 7: "LGC"}
VARIANTS = {0: "", 1: "a", 2: "s", 3: "b", 4: "c"}
PREFIXES = {0: "", 1: "R", 2: "SP"}


def decode(code):
    """Returns (main, champion): main is a list of (card code, copies). The sideboard is skipped."""
    data = iter(base64.b32decode(code + "=" * (-len(code) % 8)))

    def number():  # little-endian varint
        value, shift = 0, 0
        while True:
            byte = next(data)
            value |= (byte & 127) << shift
            if byte < 128:
                return value
            shift += 7

    version = next(data) & 15
    flagged = version == 4 or (version >= 5 and next(data) & 1)

    def card(set_id, variant):
        prefix = PREFIXES[next(data)] if flagged else ""
        return f"{SETS[set_id]}-{prefix}{number()}{VARIANTS[variant]}"

    def lists(copies, found):
        for _ in range(number()):
            size, set_id, variant = number(), number(), number()
            found += [(card(set_id, variant), copies) for _ in range(size)]

    def section(highest):
        found = []
        if version >= 5:  # only the copy counts that occur are stored
            for _ in range(number()):
                lists(number(), found)
        else:
            for copies in range(highest, 0, -1):
                lists(copies, found)
        return found

    main = section(12)
    if version >= 2:
        section(3)  # sideboard
    champion = None
    rest = list(data)
    if version >= 3 and rest and rest[0]:
        data = iter(rest[1:])
        champion = card(number(), number())
    return main, champion
