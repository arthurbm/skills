"""Count the slots read for one missing integer ID in a list and a hash table."""


def probes(table, key):
    for i in range(len(table)):
        slot = (hash(key) + i) % len(table)
        if table[slot] in (None, key):
            return i + 1
    return len(table)


print("      IDs   list reads   table probes")
for size in (1_000, 10_000, 100_000, 1_000_000):
    keys = list(range(0, 2 * size, 2))
    table = [None] * (2 * size)
    for key in keys:
        slot = hash(key) % len(table)
        assert table[slot] is None
        table[slot] = key

    missing = 2 * size
    for reads, key in enumerate(keys, 1):
        if key == missing:
            break
    print(f"{size:9,}   {reads:10,}   {probes(table, missing):12,}")
