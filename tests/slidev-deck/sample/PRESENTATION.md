# Presentation: How a hash table finds a key

## Agreement

- **Setting**: In a room, not yet known: a classroom with a projector.
- **Audience**: Second-year computing students who know lists and sorting and have not met hashing. Nobody is asked to answer aloud.
- **Thesis**: With well-distributed probes and spare slots, a hash table can keep the average search short as it grows.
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

Cormen, Leiserson, Rivest and Stein, _Introduction to Algorithms_, 3rd ed.: [§11.2 and §11.4](https://www.khoury.northeastern.edu/home/vip/teach/Algorithms/7_hash_RBtree_simpleDS/CLRS_hashes.pdf) for collision handling and Theorem 11.6 for misses under uniform hashing.

[Princeton COS 226, Hash Tables](https://www.cs.princeton.edu/courses/archive/fall14/cos226/lectures/study/34HashTables%2B35SearchingApplications.html) for the linear probing estimate at half load.

[CompHist, Data Structures](https://www.geschichte-der-informatik.de/articles/data_structures/) for Luhn, Dumey and Peterson.

[lookup.py](lookup.py) counts reads for the first absent even ID after a sequence of even IDs. The illustrated names use hypothetical hash values.

## Outline

Arc: the cost the audience already pays, the idea that removes it, the cost that remains. Running example: looking up one name among a million.

### Opening (0.5 min)

1. Cover: How a hash table finds a key (Backdrop)

### 1. The problem (3 min)

1. Section opener: Why looking up a name gets slower as the list grows
2. We can start the search close to the key (the agenda, Outline)
3. Searching a list gets slower with every item added
4. Sorting helps, but each lookup still grows with the list
5. Full figure, photograph to find: a phone book is a sorted list, opened near the middle

### 2. The idea (5 min)

1. Section opener: Compute where to start looking
2. A hash tells us where to start looking
3. These three keys hash to different slots
4. A missing ID makes us read the whole list (the room guesses the number of probes before the demo, Predict)
5. In this example the table needs just two probes (live demo, with its saved output as the backup, Terminal)
6. Spare slots can keep lookups short as the table grows

### 3. The cost (11.5 min)

1. Section opener: What a hash table pays for its speed, and how to keep it low
2. Our table trades space and sorted order for speed (Compare)
3. Two keys can hash to one slot, and the table needs a rule for it (chaining, double hashing, linear probing, one per click, Swap)
4. Hashing went from an internal memo to print in three years (Timeline)
5. With uniform hashing, load bounds the average miss cost
6. At 90% load, uniform hashing bounds the mean at ten probes (the general bound moves aside for its instance, Flip)
7. Full figure: the upper bound on the expected probes for a miss under uniform hashing
8. The bound for uniform hashing rises steeply past 75%
9. The uniform hashing bound grows fivefold from 50% to 90% (NumberRoll)
10. Chaining keeps every key that lands in a slot on a list hanging from it (Draw)
11. Linear probing takes the next free slot after a collision
12. Linear probing can make long runs even at half load (Zoom)
13. Each probe steps to the next slot until it finds the key or a gap (the explanation beside the code follows the highlight, CodeWalk)
14. Each term of the probing formula is a line of the lookup (each term linked to its line, Connect)
15. A lookup for a missing key walks on until it meets an empty slot (Travel)
16. Growing early keeps the average miss cost low under uniform hashing
17. Takeaways, left up for questions, with a link to further reading (QrLink)

Cut first if time runs short: the slide on sorting in section 1.

## Visual direction

The bare Preset, unchanged: this sample exists to exercise the template, so it keeps the template's own look.

## Forbidden terms

"Dictionary" for the structure: say "hash table", the name the slides use.

## Departures

No element tied to the subject in the Visual direction: the sample is measured under several Presets and an external theme and must stay neutral.
