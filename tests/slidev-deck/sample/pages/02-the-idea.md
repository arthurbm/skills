# A hash turns the key into the place where it is stored

```py
def slot(key, size):
    return hash(key) % size
```

<!--
The key computes its own address. 90 seconds.
-->

---

# Lookup cost stays flat as the table grows

The cost depends on how full the table is, not on how many keys it holds.

<!--
Close on the contrast with the first section. 60 seconds.
-->
