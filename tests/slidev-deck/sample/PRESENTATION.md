# Presentation: How a hash table finds a key

## Agreement

- **Setting**: In a room, not yet known: a classroom with a projector.
- **Audience**: Second-year computing students who know lists and sorting and have not met hashing. Nobody is asked to answer aloud.
- **Thesis**: A hash table answers "is this key here?" in about the same time whether it holds a hundred keys or a million.
- **Duration**: 20 min of slides, then questions with the takeaways left up; no date, this is the skill's sample.
- **Confidence in the subject**: Sure of the material.
- **Speaker notes**: Short prompts, with the time of each slide.
- **Animation level**: Essential, and ambitious on seven slides, each picked to exercise one of the Kit's motion pieces: the cover's drifting backdrop, the general bound stepping aside for its instance at nine tenths, the probes rolling as the table fills, the chain drawn key by key, the zoom into a run of keys, the terms of the probing formula linked to the lines of the lookup, and the lookup walking to an empty slot.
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

1. Cover: How a hash table finds a key (Backdrop)

### 1. The problem (3 min)

1. Section opener: Why looking up a name gets slower as the list grows
2. We go from the cost of searching to the cost of not searching (the agenda, Outline)
3. Searching a list gets slower with every item added
4. Sorting helps, but each lookup still grows with the list
5. Full figure, photograph to find: a phone book is a sorted list, opened near the middle

### 2. The idea (5 min)

1. Section opener: Compute where the key lives instead of searching for it
2. A hash turns the key into the place where it is stored
3. A hash sends each key straight to its own slot
4. The list takes a thousand times longer at a million names (the room guesses the hash table's time before the demo, Predict)
5. Timed on a laptop, the list slows a thousandfold and the hash table not at all (live demo, with its saved output as the backup, Terminal)
6. Lookup cost stays flat as the table grows

### 3. The cost (11.5 min)

1. Section opener: What a hash table pays for its speed, and how to keep it low
2. A hash table buys its flat lookup with order and spare room (Compare)
3. Two keys can hash to one slot, and the table needs a rule for it (chaining, double hashing, linear probing, one per click, Swap)
4. Hashing was in use for ten years before anyone worked out its cost (Timeline)
5. The load factor alone sets the cost of a lookup
6. At nine tenths full, the bound comes to ten probes (the general bound moves aside for its instance, Flip)
7. Full figure: the cost curve, flat until half full and steep past three quarters
8. Past three quarters full, each lookup gets expensive fast
9. Filling the table from half to nine tenths multiplies the probes by five (NumberRoll)
10. Chaining keeps every key that lands in a slot on a list hanging from it (Draw)
11. A collision sends the key on to the next free slot
12. Probing piles keys into runs, and a key that lands in a run walks to its end (Zoom)
13. Each probe steps to the next slot until it finds the key or a gap (the explanation beside the code follows the highlight, CodeWalk)
14. Each term of the probing formula is a line of the lookup (each term linked to its line, Connect)
15. A lookup for a missing key walks on until it meets an empty slot (Travel)
16. Growing the table before it fills keeps every lookup short
17. Takeaways, left up for questions, with a link to further reading (QrLink)

Cut first if time runs short: the slide on sorting in section 1.

## Visual direction

The bare Preset, unchanged: this sample exists to exercise the template, so it keeps the template's own look.

## Forbidden terms

"Dictionary" for the structure: say "hash table", the name the slides use.

## Departures

No element tied to the subject in the Visual direction: the sample is measured under several themes and must stay neutral.
