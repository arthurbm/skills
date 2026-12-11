# Presentation: How a hash table finds a key

## Agreement

- **Setting**: In a room, not yet known: a classroom with a projector.
- **Audience**: Second-year computing students who know lists and sorting and have not met hashing. Nobody is asked to answer aloud.
- **Thesis**: A hash table answers "is this key here?" in about the same time whether it holds a hundred keys or a million.
- **Duration**: 9 min of slides, no questions; no date, this is the skill's sample.
- **Confidence in the subject**: Sure of the material.
- **Speaker notes**: Short prompts, with the time of each slide.
- **Animation level**: Essential.
- **Math notation**: KaTeX, for the load factor and the bound on probes; the hash itself is code, shown as code.
- **Control on the day**: Keyboard at the laptop.
- **Public notes**: Yes; the notes are written to be read with the sample.
- **Language**: English.
- **Font floor**: 24 px main text, 18 px code and labels, because the room is not known.

## Sources

Knuth, _The Art of Computer Programming_, vol. 3, 2nd ed.: §6.1 for sequential search, §6.2.1 for binary search, §6.4 for hashing.

Cormen, Leiserson, Rivest and Stein, _Introduction to Algorithms_, 3rd ed.: §11.4 for open addressing and the bound on probes.

## Outline

Arc: the cost the audience already pays, the idea that removes it, the cost that remains. Running example: looking up one name among a million.

### Opening (0.5 min)

1. Cover: How a hash table finds a key

### 1. The problem (2 min)

1. Searching a list gets slower with every item added
2. Sorting helps, but each lookup still grows with the list

### 2. The idea (3.5 min)

1. A hash turns the key into the place where it is stored
2. A hash sends each key straight to its own slot
3. Lookup cost stays flat as the table grows

### 3. The cost (3 min)

1. The load factor alone sets the cost of a lookup
2. Past three quarters full, each lookup gets expensive fast
3. Each probe steps to the next slot until it finds the key or a gap
4. Growing the table before it fills keeps every lookup short

Cut first if time runs short: the second slide of section 1.

## Visual direction

The bare Preset, unchanged: this sample exists to exercise the template, so it keeps the template's own look.

## Forbidden terms

"Dictionary" for the structure: say "hash table", the name the slides use.

## Departures

No element tied to the subject in the Visual direction: the sample is measured under several themes and must stay neutral.
