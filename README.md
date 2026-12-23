# Negotiation Gym

Bargain against seven opponents that play by published game theory and negotiation models. When the match ends, every move you made is priced, so you can see where you gave away value.

**Play it:** https://amogh-code.github.io/negotiation-gym/

Built by Amogh Sai Krishnan. More at [All my cool projects](https://amogh-code.github.io/).

It is one HTML page. There is no server, no account and no language model. Every decision and every sentence comes from rules in this repository, and your record stays in your browser.

## How to use it

1. Pick a deal (motorbike, flat, freelance project, job offer or seed round) and an opponent. Or hide the opponent and work out who it is.
2. Drag the blue handles to build an offer. Each option shows what it is worth to you in rupees. Their numbers are hidden, and yours are hidden from them.
3. You have eight rounds. Each one costs both sides 4% of what they would gain. You can attach a statement (true or not) and ask one question a round (the answer may be a lie).
4. Read the scorecard. Replay from any round to try a different move against the same opponent.

## The opponents

| Opponent | Rule it follows | Source |
|---|---|---|
| The Pleaser | Concedes early in the match | Faratin, Sierra and Jennings (1998) |
| The Wall | Concedes near the deadline (Boulware) | Faratin, Sierra and Jennings (1998) |
| The Mirror | Returns the value of your last concession | Axelrod (1984); Faratin and others (1998) |
| The Judge | Rejects lopsided deals, even profitable ones | Fehr and Schmidt (1999) |
| The Bluffer | Sends false signals over a steady concession | Crawford and Sobel (1982) |
| The Reader | Updates up to 405 hypotheses about you with Bayes’ rule | Hindriks and Tykhonov (2008) |
| The Theorist | Offers the alternating-offers equilibrium | Rubinstein (1982) |

These are adaptations. The papers give the shape of each rule. The parameters (how fast, how patient, how much weight) were set by hand and tuned by simulation, not fitted to human data.

## How the scoring works

An opponent’s reply depends only on the cards and the moves so far. So from any position the engine can play out dozens of continuations against that exact opponent and record the most you could still have gained. The cost of a move is that number before the move minus the number after it. The costs add up exactly to everything you missed.

Two limits are worth knowing. The benchmark uses hindsight, with their cards face up, so 100% is not a realistic target. And the search covers a fixed family of lines, so the true best could be slightly higher.

The map plots every possible deal, the efficient frontier, and the Nash bargaining solution (Nash, 1950).

## Code

| File | Job |
|---|---|
| `src/scenarios.js` | The five deals and the seven opponents’ parameters |
| `src/engine.js` | Dealing, beliefs, decision rules, one round of play |
| `src/analysis.js` | Pricing of moves, frontier, missed trades |
| `src/speech.js` | Opponent lines and scorecard sentences |
| `src/ui.js`, `src/style.css` | Screens |
| `build.js` | Joins everything into `docs/index.html` |

Plain JavaScript, no dependencies.

```
node build.js                      # build the page
node --test test/engine.test.js    # run the tests
node test/bench.js 4               # simple strategies against every opponent
```

## References

- Axelrod, R. (1984). *The Evolution of Cooperation*. Basic Books.
- Crawford, V. and Sobel, J. (1982). Strategic information transmission. *Econometrica*, 50(6).
- Faratin, P., Sierra, C. and Jennings, N. R. (1998). Negotiation decision functions for autonomous agents. *Robotics and Autonomous Systems*, 24(3–4).
- Fehr, E. and Schmidt, K. M. (1999). A theory of fairness, competition, and cooperation. *Quarterly Journal of Economics*, 114(3).
- Hindriks, K. and Tykhonov, D. (2008). Opponent modelling in automated multi-issue negotiation using Bayesian learning. *AAMAS 2008*.
- Nash, J. F. (1950). The bargaining problem. *Econometrica*, 18(2).
- Rubinstein, A. (1982). Perfect equilibrium in a bargaining model. *Econometrica*, 50(1).

The typeface is Archivo, under the SIL Open Font License (`fonts/OFL.txt`).
