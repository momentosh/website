---
title: How Momento decides who mentors whom
description: Inside the algorithm that turns the interests, preferences and choices on the application form into matches — the score of each pair, the optimization model, and what it doesn't do.
---

Every cycle starts with the same question: who talks to whom? Dozens of mentors, each with a
field, a background and a limit on how many mentees they can take, and hundreds of people who
want in. Done by hand, this matching becomes a huge spreadsheet and a decision nobody can
explain afterwards — why did Ana end up with João and not with Maria?

To solve this, we built an optimization model — and the product decisions are built into it.

## The problem isn't choosing one pair. It's choosing all of them.

Picture 30 mentors and 50 mentees, with each mentor taking one to three people. The number of
possible matchings is gigantic, but size isn't the problem: the choices compete with each other.

If you take the mentee with the best match and give them their dream mentor, you may have taken
that mentor away from someone for whom they were the only good option. The perfect choice for one
person can be the worst one for the group. This is the kind of decision intuition can't solve —
and mathematics solves well.

Try it yourself. There are four mentees, three mentors and four spots. When you pick someone, you
see their score with each mentor, and whatever the two have in common is highlighted. Further down
we show how that score is calculated. If you'd rather just look, press "Watch the simulation".

```figura
parear
```

Ana asked for Davi by name, and that is the highest score on the screen. But Davi is also the only
good option for Caio. When she goes with Rita, she loses a little, and the group gains a lot.

## From the form to the number

The starting point is the application form, read straight from Google Sheets or from a CSV file.
Before any calculation, the data goes through three steps:

- **Column mapping**: the form changes from cycle to cycle, so the system translates the column
  names into the ones the model expects, without touching the code.
- **Column combination**: when the same information is spread across two questions (two career
  columns, for example), they are joined before the mapping.
- **Validation**: required columns, duplicate IDs, unexpected interests and careers. Whatever gets
  past that is reported, not hidden.

What comes out, for each person: interests, career paths they want to explore, preferences about
who mentors them, the name of a specific mentor if there is one — and, for mentors, how many people
they agree to take.

## The compatibility score

For each possible pair, the model calculates a score of up to 1: the weighted sum of four signals —
**preferred mentor (50%)**, **preferences (30%)**, **interests (10%)** and **career (10%)**.

Now the application is yours. Select what you want and watch each mentor's score take shape. The
space each criterion takes up in the bar is its weight.

```figura
nota
```

What each one measures:

### Preferred mentor

It is 1 if the mentee named the mentor, 0 if not. The field is free text, and some people write only
a first name, list several mentors or send a whole paragraph. So the model searches the text for the
parts of each mentor's name, ignoring case and accents. A part that only one mentor has is enough. If
there are two Letícias, "Letícia" alone doesn't count for either of them: another part of the name is
needed, such as the surname.

With half of the total weight, the direct choice is the strongest signal. It isn't absolute: if that
mentor has no spots left, or if another mentee depends on them to avoid being left with no one, the
optimization may assign someone else. The large weight says the preference almost always wins — not
that it always does.

### Preferences

The mentee marks which aspects matter — gender, same university, same major. The score is the fraction
of those preferences the mentor satisfies. Someone who marks one and gets it scores 1; someone who marks
two and gets one scores 0.5. Someone who marks nothing gets 0 on this criterion, and it simply carries no
weight in the decision.

### Interests

What counts is the order in which the mentee chose the areas: the first is worth 4, the second 3 and the
third 2. The score is the fraction of that priority the mentor covers. Someone who marked three areas and
finds a mentor with only the first gets 4 out of 9, about 0.44.

Before the calculation, the model treats different names for the same thing as equal ("Deep Learning"
counts as Artificial Intelligence, for example). A FullStack mentor also covers people who asked for
Backend or Frontend.

### Career

The mentee can mark more than one path — startup, big tech, entrepreneurship, research. The score is the
share of those paths in which the mentor has experience. If the mentee wants startup and research and the
mentor only has startup, the score is 0.5. A mentor with a varied background tends to do better, because
they cover more of what the person wants to explore.

### An example

A Computer Science mentee at UFPE marked **Backend** as her first interest and **Data Science** as her
second, wants to explore **startup** and asked for someone **from the same university**. Two mentors compete
for her:

- **Mentor A** — interests in Backend and Operations Research, startup experience, from the same
  university. Interests 0.57, career 1.00, preferences 1.00. **Final score: 0.46.**
- **Mentor B** — interest in Data Science, big tech experience, from another university. Interests 0.43,
  career 0.00, preferences 0.00. **Final score: 0.04.**

If the mentee had written Mentor B's name on the form, he would gain another 0.5 and move ahead (0.54).
That is how a direct preference works in practice.

### Not repeating a mentor

Someone who has already taken part in a cycle shouldn't, in principle, end up with the same person again.
When a pair repeats a previous round, the model takes 0.5 off its score. It's a discount, not a ban: if
there is no other way, the repeat happens and is recorded for the team to review.

The value is deliberate. It is the most a mentor nobody asked for can score, so a casual repeat loses to
any reasonable alternative. Someone who asks for the same mentor by name cancels the discount, and the pair
goes back to competing on the other criteria. With the discount, a pair's score can drop below zero.

## The whole group, not each pair

With all the scores calculated, the problem becomes an **integer linear program**. Each possible pair has a
decision variable: 1 if it is matched, 0 if not. The goal is to maximize the sum of the scores of all the
matches:

$$
\begin{aligned}
\max \quad & \sum_{i \in I} \sum_{j \in J} b_{ij}\, x_{ij} \\[1.2em]
\text{subject to} \quad & \sum_{i \in I} x_{ij} = 1 && \forall\, j \in J \\[0.6em]
& \sum_{j \in J} x_{ij} \le q_i && \forall\, i \in I \\[0.6em]
& x_{ij} \in \{0, 1\}
\end{aligned}
$$

Here $I$ is the set of mentors and $J$ the set of mentees. $b_{ij}$ is the score of the pair, $q_i$ is how
many people mentor $i$ agrees to take, and $x_{ij}$ is the decision: 1 if the two are matched, 0 if not.

This is the group from the start of the post, now the way the solver sees it: a grid of scores. Choose one
mentor in each row and look for the highest total without going over the available spots.

```figura
solver
```

With four people you can test everything. With dozens, the number of combinations explodes, and that's where
optimization comes in.

The first two constraints are the heart of the model. The first says that **each mentee has exactly one
mentor** — it isn't a bonus to aim for, it's a rule. If there isn't room for everyone, the model doesn't
return a list with people left out: it becomes infeasible, and the team has to act (increase capacity, open
more spots) before running it again. The second keeps a mentor from getting more people than they agreed to
take.

There is also an optional constraint: every mentor must have at least one mentee. It makes sure nobody is left
out of the program, and it is turned off automatically when there are fewer mentees than mentors — a case in
which the requirement would be impossible.

> What the solver delivers isn't the best mentor for each person. It's the best combination of all the pairs
> at once. Sometimes one person doesn't get their first choice so that two or three others get a much better
> one.

## Who solves it

The model is solved by **HiGHS**, an open source optimization solver. In a test scenario, 50 mentors and 75
mentees produce 3,750 binary variables — and the optimal solution came out in about 0.05 seconds. It isn't
brute force: the solver proves that no better combination exists for the given model.

That sentence hides an important part: **for the given model**. The optimum is optimal with respect to the
scores and constraints we defined. Mathematics doesn't decide whether a preferred mentor is worth more than
interests; that is a product decision, made by people and reviewed every cycle.

## What the algorithm doesn't do

It's worth being explicit about the limits:

- **It doesn't measure chemistry.** What goes in is what the person wrote on the form. Two people with a high
  score may not get along; two with an average one may build an excellent relationship.
- **It doesn't understand free text.** The only open answer that enters the calculation is the preferred
  mentor's name, and the model only looks for names in it. The rest is for whoever reads the application.
- **It doesn't standardize everything.** University and course names still depend on people writing them
  consistently. It's a known point for improvement.
- **It may have more than one optimal solution.** When two combinations tie, the solver picks one. Small
  score differences between matches shouldn't be read as a verdict.
- **It doesn't learn from the sessions.** What happens in the conversations doesn't feed back into the model
  yet. That's the natural next step.

## A result you can audit

The output is a table with each match, the score of that pair and how many spots each mentor used. From it,
the team tracks the average, minimum and maximum benefit, and how many mentors were used. Two guarantees come
from the model's own constraints: when there is a solution, every mentee leaves with a mentor and no mentor
goes over their limit.

More important than the numbers is what they make possible: discussing an assignment with data in hand,
adjusting a weight and running it again, and explaining to anyone why that pair happened. That shift — from
guesswork documented in a spreadsheet to a reproducible decision — is what motivated the project.

## Open, on purpose

The algorithm's code is open source and lives at
[github.com/momentosh/algo-mentoria](https://github.com/momentosh/algo-mentoria). The weights, the capacities
and the column mapping sit in a configuration file, and the code has automated tests.

If you want to understand the calculation from the inside, suggest a new criterion or point out where the
model gets it wrong, the repository is open for that. The question "who mentors whom" is too human to stay
hidden in a black box.
