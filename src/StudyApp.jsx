import React, { useState, useEffect, useRef } from "react";

// ============================================================================
// MathJax rendering component
// Wraps content and triggers MathJax typeset whenever content changes.
// Use $...$ for inline math and $$...$$ for display math.
// ============================================================================

// Renders text with **bold** markdown and supports MathJax via $...$
// Uses a key based on text content to force React to fully remount when text
// changes — necessary because MathJax mutates the DOM and React's reconciliation
// doesn't know to re-render those nodes.
function RichText({ text, className = "", style = {} }) {
  const ref = useRef(null);
  useEffect(() => {
    if (window.MathJax && window.MathJax.typesetPromise && ref.current) {
      // Clear any previous MathJax-rendered content
      if (window.MathJax.typesetClear) {
        try { window.MathJax.typesetClear([ref.current]); } catch (e) {}
      }
      window.MathJax.typesetPromise([ref.current]).catch(() => {});
    }
  }, [text]);

  // Process markdown-style bold and line breaks
  const processed = text
    .split("\n")
    .map((line, i) => {
      const parts = [];
      let lastIdx = 0;
      const boldRegex = /\*\*(.+?)\*\*/g;
      let match;
      while ((match = boldRegex.exec(line)) !== null) {
        if (match.index > lastIdx) {
          parts.push(line.slice(lastIdx, match.index));
        }
        parts.push(<strong key={`${i}-${match.index}`}>{match[1]}</strong>);
        lastIdx = match.index + match[0].length;
      }
      if (lastIdx < line.length) {
        parts.push(line.slice(lastIdx));
      }
      return (
        <React.Fragment key={i}>
          {parts.length > 0 ? parts : line}
          {i < text.split("\n").length - 1 && <br />}
        </React.Fragment>
      );
    });

  return (
    <div ref={ref} key={text} className={className} style={style}>
      {processed}
    </div>
  );
}

// ============================================================================
// FLASHCARD CONTENT
// All memorization material from the study plan, organized by topic.
// Cards now use LaTeX (rendered by MathJax) and include a "why" explanation.
// ============================================================================

const FLASHCARD_DECKS = {
  sums: {
    name: "Asymptotic Sums",
    description: "$\\sum f(i) \\to O(n^a \\log^b n)$",
    cards: [
      {
        front: "$\\sum_{i=1}^{n} i^p$ for $p \\geq 0$",
        back: "$\\Theta(n^{p+1})$, so $(a, b) = (p+1, 0)$",
        why: "**Why:** The sum is dominated by its largest terms (near $i = n$). The last term alone is $n^p$, and there are $n$ terms, so an upper bound is $n \\cdot n^p = n^{p+1}$. The matching lower bound: at least $n/2$ of the terms are $\\geq (n/2)^p$, giving $\\frac{n}{2} \\cdot \\frac{n^p}{2^p} = \\Theta(n^{p+1})$. Concretely: $\\sum i = n(n+1)/2 = \\Theta(n^2)$, and $\\sum i^2 = \\Theta(n^3)$."
      },
      {
        front: "$\\sum_{i=1}^{n} \\frac{1}{i}$ (harmonic sum)",
        back: "$\\Theta(\\ln n)$, so $(a, b) = (0, 1)$",
        why: "**Why:** Compare to the integral $\\int_1^n \\frac{1}{x}\\,dx = \\ln n$. The sum $H_n = 1 + \\frac{1}{2} + \\frac{1}{3} + \\cdots + \\frac{1}{n}$ is sandwiched between $\\ln n$ and $\\ln n + 1$. This sits exactly between $O(1)$ and $O(n^\\epsilon)$ for any $\\epsilon > 0$ — it grows, but only logarithmically. **Memorize this one cold.**"
      },
      {
        front: "$\\sum_{i=1}^{n} \\frac{1}{i^p}$ for $p > 1$",
        back: "$\\Theta(1)$, so $(a, b) = (0, 0)$",
        why: "**Why:** This is a $p$-series with $p > 1$, a classical convergent series. Integral test: $\\int_1^\\infty x^{-p}\\,dx = \\frac{1}{p-1}$, finite. The sum is bounded above by $1 + \\frac{1}{p-1}$, a constant independent of $n$. **The midterm trap:** you saw $\\sum 3/i^{1.7}$ on M1 Q3 and M2 Q3 and wrote $O(\\ln n)$ both times. Exponent $1.7 > 1$ kills the harmonic-like growth — it converges. The rule: exponent $> 1 \\Rightarrow$ constant; $= 1 \\Rightarrow \\ln n$; $< 1 \\Rightarrow$ grows polynomially."
      },
      {
        front: "$\\sum_{i=1}^{n} \\frac{1}{i^p}$ for $0 < p < 1$",
        back: "$\\Theta(n^{1-p})$, so $(a, b) = (1-p, 0)$",
        why: "**Why:** Same integral test, but $\\int_1^n x^{-p}\\,dx = \\frac{n^{1-p} - 1}{1-p} = \\Theta(n^{1-p})$. The sum tracks the integral. Concretely: $\\sum 1/\\sqrt{i}$ has $p = 1/2$, giving $\\Theta(\\sqrt{n})$. Notice the symmetry: as $p$ moves from 0 to 1, growth slows from $\\Theta(n)$ down to $\\Theta(\\ln n)$; past $p = 1$ it stops growing entirely."
      },
      {
        front: "$\\sum_{i=1}^{n} c^i$ for $0 < c < 1$",
        back: "$\\Theta(1)$, so $(a, b) = (0, 0)$",
        why: "**Why:** Geometric series with ratio $|c| < 1$ converges to $\\frac{c}{1-c}$ even as $n \\to \\infty$. Each term is a constant fraction of the previous, so the total is a geometric multiple of the first term. **This shows up in recurrence analysis constantly:** when $T(n) = T(n/2) + n$, the per-level work forms a geometric series with ratio $1/2$, summing to $\\Theta(n)$."
      },
      {
        front: "$\\sum_{i=1}^{n} c^i$ for $c > 1$",
        back: "$\\Theta(c^n)$ — exponential, doesn't fit $n^a \\log^b$ form",
        why: "**Why:** Geometric with ratio $> 1$ blows up. Closed form: $\\frac{c^{n+1} - c}{c - 1}$, dominated by $c^n$. The last term alone is $c^n$, and the sum is at most $\\frac{c}{c-1} \\cdot c^n$. **When this matters:** if a problem has $\\sum 2^i$ for $i$ up to $n$, total work is $2^n$, exponential — usually a sign you're brute-forcing something NP-hard."
      },
      {
        front: "$\\sum_{i=1}^{\\log n} c^i$ for $c > 1$",
        back: "$\\Theta(n^{\\log_2 c})$, so $(a, b) = (\\log_2 c, 0)$",
        why: "**Why:** Geometric with $c > 1$ is dominated by its largest term, here $c^{\\log_2 n}$. Use $c^{\\log_2 n} = (2^{\\log_2 c})^{\\log_2 n} = n^{\\log_2 c}$. **This is the leaf-count of a recurrence tree:** when $T(n) = c \\cdot T(n/2) + \\ldots$ has $c$ subproblems each of size $n/2$, the leaf count is exactly $c^{\\log_2 n} = n^{\\log_2 c}$ — the leaves-heavy case of the master theorem."
      },
      {
        front: "Multi-term sum: $\\sum_{i=1}^n \\left( \\frac{n}{5^i} + \\frac{1}{i^{1/5}} \\right)$ (M2 Q2)",
        back: "$\\Theta(n)$, so $(a, b) = (1, 0)$",
        why: "**Why (split-and-max rule):** When the summand has multiple parts, distribute the outer sum and analyze each piece — the total is $\\Theta$ of the **maximum**. First piece: $n \\cdot \\sum (1/5)^i = n \\cdot \\Theta(1) = \\Theta(n)$. Second piece: $\\sum i^{-1/5} = \\Theta(n^{4/5})$ by the $p < 1$ rule. Max is $\\Theta(n)$. **You scored partial credit on M2.** The trap is forgetting to split, or summing the bounds instead of taking the max."
      },
      {
        front: "$\\sum_{i=1}^{n} \\log i$",
        back: "$\\Theta(n \\log n)$, so $(a, b) = (1, 1)$",
        why: "**Why (Stirling):** $\\sum_{i=1}^n \\log i = \\log(n!)$. By Stirling, $n! \\approx \\sqrt{2\\pi n}\\,(n/e)^n$, so $\\log(n!) \\approx n \\log n - n + O(\\log n) = \\Theta(n \\log n)$. Lower bound intuition: half the terms are at least $\\log(n/2)$, giving $\\frac{n}{2} \\log(n/2) = \\Theta(n \\log n)$. **This is the lower bound for comparison-based sorting.**"
      },
      {
        front: "$\\sum_{i=1}^{n} i \\log i$",
        back: "$\\Theta(n^2 \\log n)$, so $(a, b) = (2, 1)$",
        why: "**Why:** Treat $\\log i$ as roughly $\\log n$ for the upper half of terms. The last $n/2$ terms each contribute at least $(n/2)\\log(n/2)$, and there are $n/2$ of them, giving lower bound $\\Theta(n^2 \\log n)$. Upper bound: each term $\\leq n \\log n$, times $n$ terms gives $n^2 \\log n$. **General pattern:** $\\sum i^p \\log^q i = \\Theta(n^{p+1} \\log^q n)$."
      },
      {
        front: "$\\sum_{i=1}^{n} (1 - 0.00381)^i$ (M1 Q4 — you got WRONG)",
        back: "$\\Theta(1)$, so $(a, b) = (0, 0)$",
        why: "**Why:** This is M1 Q4 — you wrote $O(2^n)$. The base is $0.99619 < 1$, so this is a convergent geometric series. Don't be fooled by complicated-looking constants! Always check whether the base is $< 1$ or $> 1$ — that determines everything. The form $(1 - \\epsilon)^i$ for small $\\epsilon > 0$ is still $< 1^i$, hence convergent."
      },
      {
        front: "$\\sum_{i=1}^{\\log n} (7/6)^i$ (HW1 Q3 / HW3 Q1)",
        back: "$\\Theta(n^{\\log_2(7/6)})$, $\\log_2(7/6) \\approx 0.222$, so $(a, b) \\approx (0.222, 0)$",
        why: "**Why:** Geometric with ratio $7/6 > 1$, dominated by the last term: $(7/6)^{\\log_2 n} = n^{\\log_2(7/6)}$. Numerically, $\\log_2(7/6) = \\log_2 7 - \\log_2 6 \\approx 2.807 - 2.585 \\approx 0.222$. Tiny $a$ values like $0.22$ might look weird, but they're correct — the sum grows polynomially but very slowly."
      },
    ],
  },
  recurrences: {
    name: "Recurrence Trees",
    description: "$T(n) = \\sum T(n/c_i) + f(n)$",
    cards: [
      {
        front: "Master rule: $T(n) = \\sum_i T(n/c_i) + n$. Define $s = \\sum_i 1/c_i$. What are the three regimes?",
        back: "$s < 1$: ROOT-HEAVY $\\Rightarrow T = \\Theta(n)$, $(1, 0)$\n$s = 1$: BALANCED $\\Rightarrow T = \\Theta(n \\log n)$, $(1, 1)$\n$s > 1$: LEAVES-HEAVY $\\Rightarrow T = \\Theta(n^d)$ where $d$ solves $\\sum (1/c_i)^d = 1$",
        why: "**Why:** At depth $k$, total problem size across all subproblems is $n \\cdot s^k$. Per-level work is proportional to this. **If $s < 1$:** levels shrink geometrically — root dominates, total $\\Theta(n)$. **If $s = 1$:** every level does $\\Theta(n)$ work, with $\\Theta(\\log n)$ levels, giving $\\Theta(n \\log n)$. **If $s > 1$:** levels grow geometrically — leaves dominate. For uniform branching $T(n) = k \\cdot T(n/c)$, leaf count is $k^{\\log_c n} = n^{\\log_c k}$, so $d = \\log_c k$."
      },
      {
        front: "$T(n) = 3T(n/3) + 6n$",
        back: "$s = 3 \\cdot \\frac{1}{3} = 1$, BALANCED. $T = \\Theta(n \\log n)$, $(a, b) = (1, 1)$",
        why: "**Why:** Three subproblems of size $n/3$. At level $k$: $3^k$ subproblems each of size $n/3^k$, work $3^k \\cdot 6(n/3^k) = 6n$. With $\\log_3 n$ levels each doing $6n$ work, total is $\\Theta(n \\log n)$. This is the recurrence for **3-way mergesort** — same asymptotic as 2-way, different constant."
      },
      {
        front: "$T(n) = 4T(n/5) + 2n$",
        back: "$s = 4/5 < 1$, ROOT-HEAVY. $T = \\Theta(n)$, $(a, b) = (1, 0)$",
        why: "**Why:** Each level does less work than the one above (geometric decay with ratio $4/5$). At level $k$: work $4^k \\cdot 2(n/5^k) = 2n \\cdot (4/5)^k$. Sum: $2n \\cdot \\frac{1}{1 - 4/5} = 10n = \\Theta(n)$. **Root dominates** because the geometric series is bounded by the first term times a constant."
      },
      {
        front: "$T(n) = 5T(n/4) + 2n$",
        back: "$s = 5/4 > 1$, LEAVES-HEAVY. $T = \\Theta(n^{\\log_4 5}) \\approx \\Theta(n^{1.16})$, $(a, b) \\approx (1.16, 0)$",
        why: "**Why:** Per-level work grows by factor $5/4$ each level — leaves dominate. Number of leaves: $5^{\\log_4 n} = n^{\\log_4 5}$. Each leaf does $\\Theta(1)$ work, giving $\\Theta(n^{\\log_4 5})$. Compute: $\\log_4 5 = \\frac{\\ln 5}{\\ln 4} \\approx \\frac{1.609}{1.386} \\approx 1.16$."
      },
      {
        front: "$T(n) = T(n/2) + T(n/3) + n$",
        back: "$s = \\frac{1}{2} + \\frac{1}{3} = \\frac{5}{6} < 1$, ROOT-HEAVY. $T = \\Theta(n)$, $(a, b) = (1, 0)$",
        why: "**Why:** Two subproblems with different sizes. Combined size: $n/2 + n/3 = 5n/6 < n$. Combined work shrinks per level by factor $5/6$, so geometric series sums to $O(n)$. This is HW2 Q2 — the **non-uniform branching** case. The rule still applies: just sum the $1/c_i$ values."
      },
      {
        front: "$T(n) = T(5n/6) + \\log n$",
        back: "$s = 5/6 < 1$, but $f(n) = \\log n$. $T = \\Theta(\\log^2 n)$, $(a, b) = (0, 2)$",
        why: "**Why:** The 'root dominates' result $T = \\Theta(f(n))$ assumed $f(n) = n$. With sub-linear $f$, you need more care. Tree depth: $\\log_{6/5} n = \\Theta(\\log n)$ levels. Each level does $\\log(\\text{current size}) \\leq \\log n$ work. With $\\Theta(\\log n)$ levels of $\\Theta(\\log n)$ work: $\\Theta(\\log^2 n)$. **General rule:** when $f$ is poly-logarithmic, expect an extra log factor from depth."
      },
      {
        front: "$T(n) = T(2n/9) + T(3n/7) + T(22n/63) + n$ (M1 Q7 — you got WRONG)",
        back: "$s = \\frac{14}{63} + \\frac{27}{63} + \\frac{22}{63} = \\frac{63}{63} = 1$, BALANCED. $(a, b) = (1, 1)$",
        why: "**Why this trips students up:** The fractions look ugly, but the trick is to find a common denominator. $\\frac{2}{9} = \\frac{14}{63}$, $\\frac{3}{7} = \\frac{27}{63}$, $\\frac{22}{63} = \\frac{22}{63}$. Sum: $14 + 27 + 22 = 63$, so $s = 1$ exactly. **Your error:** you wrote $\\ell = 63$, which came from summing the **denominators** instead of computing $s$. The $\\ell$ in $n^k \\log^\\ell n$ has nothing to do with the denominators — it's whether the recurrence is balanced (1) or not (0)."
      },
      {
        front: "$T(n) = T(n/3) + T(2n/5) + T(4n/15) + n$ (M2 Q6 — you got RIGHT)",
        back: "$s = \\frac{5}{15} + \\frac{6}{15} + \\frac{4}{15} = 1$, BALANCED. $(a, b) = (1, 1)$",
        why: "**Why you got this right:** Common denominator 15: $\\frac{1}{3} = \\frac{5}{15}$, $\\frac{2}{5} = \\frac{6}{15}$, $\\frac{4}{15} = \\frac{4}{15}$. Sum is $15/15 = 1$. Balanced case. Same reasoning as M1 Q7 — **always reduce fractions to a common denominator first**, then add."
      },
      {
        front: "$T(n) = 2T(n/2) + n$",
        back: "$s = 1$, BALANCED. $T = \\Theta(n \\log n)$, $(1, 1)$. Mergesort.",
        why: "**Why:** The canonical mergesort recurrence. Each level does $\\Theta(n)$ work (combining), and there are $\\log n$ levels. Memorize this as your reference for $s = 1$ behavior with linear $f$."
      },
      {
        front: "$T(n) = 2T(n/2) + 1$",
        back: "$s = 1$ but $f(n) = 1$. Leaves dominate: $T = \\Theta(n)$, $(1, 0)$",
        why: "**Why an exception?** With $s = 1$ and $f(n) = n$, all levels do $n$ work giving $n \\log n$. Here $f(n) = 1$ — each subproblem only does constant non-recursive work. The leaves do all the work: $2^{\\log n} = n$ leaves, each $\\Theta(1)$, gives $\\Theta(n)$. **Lesson:** the master rule's 'balanced $\\Rightarrow n \\log n$' assumes $f(n) = n$. For sub-linear $f$, leaves can dominate even when $s = 1$."
      },
      {
        front: "$T(n) = 4T(n/2) + n^2$",
        back: "Check carefully: per-level work is constant at $\\Theta(n^2)$. $T = \\Theta(n^2 \\log n)$, $(2, 1)$",
        why: "**Why this is subtle:** Don't blindly use $s$. Compute per-level work directly. At level $k$: $4^k$ subproblems of size $n/2^k$, each doing $(n/2^k)^2 = n^2/4^k$ work. Per level: $4^k \\cdot n^2/4^k = n^2$. Every level does $n^2$ work. With $\\log n$ levels: $\\Theta(n^2 \\log n)$. **General rule:** when $f(n) = n^d$ exactly matches the leaves' growth rate (here both $n^2$), you get an extra $\\log$ factor."
      },
    ],
  },
  ordering: {
    name: "Asymptotic Ordering",
    description: "Hierarchy of common functions",
    cards: [
      {
        front: "Order from smallest to largest: $1$, $\\log\\log n$, $\\log n$, $\\log^2 n$, $\\sqrt{n}$, $n$, $n\\log n$, $n^2$, $2^{\\log^2 n}$, $2^n$, $n!$",
        back: "$1 \\prec \\log\\log n \\prec \\log n \\prec \\log^2 n \\prec \\sqrt{n} \\prec n \\prec n\\log n \\prec n^2 \\prec 2^{\\log^2 n} \\prec 2^n \\prec n! \\prec n^n$",
        why: "**Key milestones:** Constants $\\prec$ all log powers $\\prec$ all polynomials. Within polynomials, order by exponent. Quasipolynomial $2^{\\log^c n}$ for $c > 1$ sits between polynomials and $2^n$. **Trick:** to compare $f$ and $g$, take $\\log$ of both. So $\\log(n^k) = k\\log n$ vs $\\log(2^{\\log^2 n}) = \\log^2 n$ — and $\\log^2 n$ beats any constant times $\\log n$."
      },
      {
        front: "What is $O(n^{1/\\log n})$?",
        back: "$n^{1/\\log n} = 2^{(\\log n)(1/\\log n)} = 2^1 = 2$. So this is $O(1)$.",
        why: "**Why this is a common trap:** It looks like a polynomial in $n$, but the exponent depends on $n$ in a way that cancels. Always rewrite $n^x$ as $2^{x \\log n}$ when $x$ involves $n$. Here: $n^{1/\\log n} = 2^{(1/\\log n) \\cdot \\log n} = 2^1 = 2$. The function is literally constant. **Recognize this pattern:** if the exponent times $\\log n$ simplifies to a constant, the whole thing is constant."
      },
      {
        front: "Compare: $\\log(n!)$ vs $n \\log n$",
        back: "EQUAL: $\\log(n!) = \\Theta(n \\log n)$",
        why: "**Why (Stirling):** $n! \\approx \\sqrt{2\\pi n}(n/e)^n$, so $\\log(n!) \\approx n \\log n - n \\log e + \\frac{1}{2}\\log(2\\pi n) = n\\log n - \\Theta(n) = \\Theta(n \\log n)$. **Why this matters:** comparison-based sorting requires $\\Omega(\\log n!) = \\Omega(n \\log n)$ comparisons. The two notations are interchangeable in lower bounds."
      },
      {
        front: "Is $2^{2 \\log n}$ polynomial?",
        back: "Yes. $2^{2 \\log n} = (2^{\\log n})^2 = n^2$, so $O(n^2)$.",
        why: "**Why:** Use the identity $2^{\\log_2 n} = n$. Anything of the form $2^{c \\log n}$ for constant $c$ is just $n^c$. So $2^{a \\log n}$ is polynomial as long as $a$ is constant. Only when $a$ is itself a function of $n$ (like $\\log n$, giving $2^{\\log^2 n}$) do you escape polynomial territory."
      },
      {
        front: "Compare: $2^{\\sqrt{\\log n}}$ vs $\\log^k n$ for any constant $k$",
        back: "$2^{\\sqrt{\\log n}}$ grows faster than any $\\log^k n$, but slower than any $n^\\epsilon$.",
        why: "**Why:** Take logs. $\\log(2^{\\sqrt{\\log n}}) = \\sqrt{\\log n}$. $\\log(\\log^k n) = k \\log \\log n$. As $n \\to \\infty$, $\\sqrt{\\log n} \\to \\infty$ much faster than $\\log\\log n$. So $2^{\\sqrt{\\log n}}$ wins. But $\\log(n^\\epsilon) = \\epsilon \\log n$, which beats $\\sqrt{\\log n}$. **This 'subpolynomial' regime** is where derandomization and approximation algorithms often live."
      },
    ],
  },
  classification: {
    name: "$(k, \\ell)$ Classification",
    description: "Polynomial $O(m^k n^\\ell)$ runtime, or NP-hard",
    cards: [
      {
        front: "BFS, DFS, topological sort, SCC computation",
        back: "$O(m + n)$, so $(k, \\ell) = (1, 0)$ since $m \\geq n$",
        why: "**Why:** Each algorithm visits each vertex once and each edge once (or twice for undirected). Work per visit is $O(1)$, total $O(m + n)$. With assumption $n \\leq m$, simplifies to $O(m) = O(m^1 n^0)$. **Memorize:** anything that's just 'one pass over the graph' is $(1, 0)$."
      },
      {
        front: "Bipartite check, connectivity, $s$-$t$ reachability",
        back: "$O(m + n)$ via BFS/DFS, so $(k, \\ell) = (1, 0)$",
        why: "**Why:** Bipartite = 2-colorable, checked by BFS coloring alternately. Connectivity = single BFS/DFS. Reachability = BFS/DFS from $s$, check if $t$ visited. All linear. **Common HW pattern:** any 'does the graph have property X' question depending only on which vertices reach which others is $(1, 0)$."
      },
      {
        front: "Single-source shortest path, non-negative weights",
        back: "Dijkstra: $O(m + n \\log n)$ with Fibonacci heap, so $(k, \\ell) = (1, 0)$ ignoring polylog",
        why: "**Why:** Each vertex extracted once ($n$ extractions, $\\log n$ each = $n\\log n$). Each edge relaxed at most once ($m$ relaxations, $O(1)$ amortized via decrease-key). Total $O(m + n\\log n)$. The $n\\log n$ is polylogarithmic in $m$, so we treat it as polylog: $(1, 0)$."
      },
      {
        front: "Single-source shortest path, REAL (possibly negative) weights, no negative cycles",
        back: "Bellman-Ford: $O(mn)$, so $(k, \\ell) = (1, 1)$",
        why: "**Why Bellman-Ford instead of Dijkstra:** Dijkstra requires non-negative weights — it commits to a vertex's distance once extracted, wrong if a negative edge could shorten it later. Bellman-Ford uses DP: relax all $m$ edges $n - 1$ times. After $k$ relaxations, shortest paths using $\\leq k$ edges are correct. Total: $m \\cdot n$. **The extra $n$ factor is the price of supporting negative weights.**"
      },
      {
        front: "All-pairs shortest path",
        back: "Floyd-Warshall: $O(n^3)$, so $(k, \\ell) = (0, 3)$",
        why: "**Why $n^3$ not $mn$:** DP over intermediate vertices. State is (source, destination, allowed intermediates). For each of $n$ intermediate vertices, you update all $n^2$ source-destination pairs in $O(1)$. Total $n \\cdot n^2 = n^3$. Note $m$ doesn't appear at all — even sparse graphs cost $n^3$. (For sparse graphs, $n$ Dijkstras is faster: $n(m + n\\log n)$.)"
      },
      {
        front: "Minimum Spanning Tree",
        back: "Kruskal or Prim: $O(m \\log n)$, so $(k, \\ell) = (1, 0)$",
        why: "**Why:** Kruskal sorts edges ($m \\log m = m \\log n$ since $m \\leq n^2$) and uses union-find ($\\alpha(n)$ per op, nearly constant). Prim with Fib heap is $O(m + n\\log n)$. Either way, polylog times linear: $(1, 0)$. **Common variation:** max weight spanning tree is the same algorithm with negated weights."
      },
      {
        front: "Max flow / min cut, real capacities",
        back: "Shortest augmenting paths: $O(m^2 n)$, so $(k, \\ell) = (2, 1)$",
        why: "**Why $m^2 n$:** Each augmenting path takes $O(m)$ via BFS. Number of augmentations with shortest paths is $O(mn)$ (Dinic's analysis). Total: $O(m^2 n)$. **Important caveat:** with integer capacities, Ford-Fulkerson runs in $O(m\\lambda)$ where $\\lambda$ is max flow value — different parameter regimes give different best algorithms."
      },
      {
        front: "2-SAT",
        back: "$O(m + n)$, so $(k, \\ell) = (1, 0)$",
        why: "**Why 2-SAT is in P (unlike 3-SAT):** Build implication graph: each clause $(a \\vee b)$ becomes implications $\\neg a \\to b$ and $\\neg b \\to a$. Formula satisfiable iff no variable $x$ is in the same SCC as $\\neg x$. SCCs computed in linear time. **Depth of complexity:** with 2 literals per clause, satisfaction is graph reachability; with 3+, the structure is rich enough to encode arbitrary logic, jumping to NP-hard."
      },
      {
        front: "Longest path in a DAG",
        back: "DP on topological order: $O(m + n)$, so $(k, \\ell) = (1, 0)$",
        why: "**Why DAG longest path is easy but general longest path is NP-hard:** In a DAG, no cycles, so each subproblem (longest path ending at $v$) depends only on predecessors — clean DP. In a graph with cycles, you'd have to forbid revisits, requiring the visited set in the state, blowing up to exponential. **Lesson:** DAG-ness makes longest path tractable."
      },
      {
        front: "Longest Common Subsequence (LCS) of 2 strings of length $n$",
        back: "DP: $O(n^2)$, so $(k, \\ell) = (0, 2)$",
        why: "**Why $n^2$:** State is $(i, j)$ — first $i$ chars of one string, first $j$ of the other. $n^2$ states, each computed in $O(1)$. Recurrence: $L(i,j) = L(i-1, j-1) + 1$ if chars match, else $\\max(L(i-1, j), L(i, j-1))$. **For 3 strings:** state becomes $(i, j, k)$, giving $n^3$. Adding more strings stacks factors of $n$."
      },
      {
        front: "Vertex cover, max IS, clique, Hamiltonian path/cycle, TSP, 3-coloring, set cover",
        back: "All NP-HARD: $(k, \\ell) = (-1, -1)$",
        why: "**Why all of these:** Each is at the core of its problem family and provably equivalent to 3-SAT or another NP-complete problem via known reductions. **Source-target relations to know:** 3-SAT $\\to$ Independent Set $\\to$ Clique $\\to$ Vertex Cover (the 'pick a subset with property' family). Hamiltonian Path is a different family (graph traversal). Subset Sum / Partition is the numerical family. Memorize one canonical reduction per family."
      },
      {
        front: "M2 Q12: Longest weakly-increasing subsequence summing to $T$ (you wrote $\\ell = 2$)",
        back: "NP-HARD: $(-1, -1)$",
        why: "**Why NP-hard, not polynomial LIS:** LIS alone is $O(n\\log n)$, polynomial. But adding 'sums to exactly $T$' brings in subset-sum hardness. **Reduction from Subset Sum:** given $x_1, \\ldots, x_n$ and target $T$, sort them in non-decreasing order. Any weakly increasing subsequence summing to $T$ is just a subset summing to $T$ (after sorting, all subsets become weakly increasing). So Subset Sum reduces to this in poly time, making it NP-hard. **You missed this on M2** — internalize that any 'sum equals $T$' constraint usually means NP-hard."
      },
      {
        front: "M2 Q14: Decide if every pair $(s, t)$ has min cut $\\geq 1$ in directed graph",
        back: "$(k, \\ell) = (1, 0)$ — this is just strong connectivity",
        why: "**Why $(1, 0)$, not flow:** 'Every pair has min cut $\\geq 1$' means every pair has at least one path between them, in both directions = strong connectivity. Compute SCCs in $O(m + n)$; check if there's exactly one SCC. **No flow computation!** You wrote $(2, 1)$, perhaps because you saw 'min cut' and reached for max-flow. The trick is recognizing that 'min cut $\\geq 1$' is a degenerate case asking only about reachability."
      },
      {
        front: "M2 Q15: Shortest path with up to 2 edge flips allowed",
        back: "$(k, \\ell) = (1, 0)$ via layered graph + Dijkstra",
        why: "**Why polynomial, not NP-hard:** Build a 3-layer graph where layer $i$ represents 'used $i$ flips so far'. Within each layer, edges go in original direction. Crossing from layer $i$ to layer $i+1$ uses an edge in its **reversed** direction (the flip). New graph has $3n$ vertices and $\\leq 3m$ edges. Dijkstra; answer is shortest distance to any copy of $t$. Total $O(m + n\\log n)$. **Key insight:** when a 'budget' $k$ is a small constant, the layered graph trick keeps it polynomial. You marked it NP-hard."
      },
      {
        front: "HW7 Q1: Independent set of FIXED size 10",
        back: "Polynomial! $(k, \\ell) = (0, 10)$",
        why: "**Why a constant-sized constraint changes everything:** Try all $\\binom{n}{10}$ subsets, check each in $O(1)$. $\\binom{n}{10} = O(n^{10})$, polynomial. **Compare:** independent set of size $k$ where $k$ is part of input is NP-hard, because $k$ can grow with $n$. **The lesson:** 'find a structure of size $\\Theta(1)$' is always polynomial; 'find a structure of size $f(n)$' is often NP-hard."
      },
      {
        front: "HW7 Q4: Big Clique (size $\\geq n/2$)",
        back: "NP-HARD: $(-1, -1)$",
        why: "**Why scaling with $n$ is still hard:** Even though the parameter is determined by $n$, the problem is NP-hard because we can reduce CLIQUE to it. **Reduction from CLIQUE($G, k$):** given $G$ and $k$, pad $G$ with appropriate isolated vertices to make $G'$ such that $G'$ has clique of size $\\geq |G'|/2$ iff $G$ has clique of size $k$. Polynomial reduction; thus Big Clique is NP-hard."
      },
      {
        front: "HW9 Q1: Min weight subset of edges connecting every pair of vertices",
        back: "This is just MST! $(k, \\ell) = (1, 0)$",
        why: "**Why MST:** 'Connects every pair' = spanning + connected. Min weight = MST by definition. **Don't be fooled by paraphrases** — the same problem appears under many names: minimum cost spanning subgraph, full-connectivity network design, etc. They're all MST."
      },
      {
        front: "HW9 Q2: Shortest walk visiting every vertex (directed weighted graph)",
        back: "NP-HARD: $(-1, -1)$ — this is TSP",
        why: "**Why TSP:** A walk visiting every vertex of minimum total weight is exactly the Traveling Salesman Problem. Directed TSP is NP-hard. **Subtle distinction:** if 'visits every vertex' means *exactly* once (no revisits), it's directed Hamiltonian path, also NP-hard. Either way, NP-hard."
      },
      {
        front: "HW8 Q5: Maximum weight spanning tree",
        back: "$(k, \\ell) = (1, 0)$ — same as MST with negated weights",
        why: "**Why max ST is no harder than min ST:** Negate all edge weights, run MST, you get the maximum (under original weights). Cut/cycle properties of MST flip cleanly: the **lightest** edge across a cut becomes the **heaviest** under negation. **General principle:** any 'max' version of an MST-style problem is the same complexity as the 'min' version."
      },
    ],
  },
  reductions: {
    name: "NP-Hardness Reductions",
    description: "Canonical reductions to memorize",
    cards: [
      {
        front: "Direction rule for proving $Y$ is NP-hard",
        back: "Reduce FROM a known-hard $X$ TO $Y$. Given an instance of $X$, build an instance of $Y$ in polynomial time. Prove $X$-yes $\\iff$ $Y$-yes.",
        why: "**Why this direction and not the reverse:** If you reduce $Y$ to $X$, you've shown $Y$ is *no harder* than $X$ — $Y$ might still be easy. To prove $Y$ is hard, show that solving $Y$ would let you solve a known-hard problem $X$ — i.e., $Y$ is *at least as hard*. **Your M2 Q20 mistake:** you wrote 'reduce to Subset Sum' for the Grading problem, claiming this proves NP-hardness. Wrong direction! And anyway Grading is in P (min-cut). Always label your reduction as $X \\to Y$ where $X$ is known-hard."
      },
      {
        front: "Reduction: Hamiltonian Path $\\to$ Degree-2 Spanning Tree",
        back: "Identity reduction: same graph $G$. A spanning tree of max degree 2 IS a Hamiltonian path.",
        why: "**Why:** A spanning tree has $n - 1$ edges, is connected, and acyclic. If max degree is 2, it has exactly 2 leaves and a chain of degree-2 vertices — that's a path. A path that spans all vertices = Hamiltonian path. **Forward ($\\Rightarrow$):** Ham path edges form a degree-2 spanning tree. **Backward ($\\Leftarrow$):** A degree-2 spanning tree must be a path visiting all vertices. **This is M2 Q17 part 1** — exactly what the rubric wanted."
      },
      {
        front: "Reduction: Hamiltonian Path $\\to$ Degree-$\\Delta$ Spanning Tree for $\\Delta \\geq 3$",
        back: "Attach $\\Delta - 2$ auxiliary leaves to each vertex of $G$, getting $G'$. A degree-$\\Delta$ spanning tree of $G'$ exists iff $G$ has a Hamiltonian path.",
        why: "**Why the leaves trick:** With $\\Delta = 2$ the tree must be a path. With $\\Delta \\geq 3$, the tree has more flexibility. We add leaves to absorb the extra degree slack. Each original $v$ has $\\Delta - 2$ pendant leaves; in the spanning tree, those contribute $\\Delta - 2$ to $v$'s degree. The remaining budget is $\\Delta - (\\Delta - 2) = 2$ — same as before. So original vertices form a degree-2 substructure = Hamiltonian path. **This is M2 Q17 part 2.**"
      },
      {
        front: "Reduction: 3-SAT $\\to$ Independent Set",
        back: "For each clause, build a triangle of 3 vertices (one per literal). Add edges between every literal and its negation across all triangles. Ask: is there an IS of size $m$ (number of clauses)?",
        why: "**Why this works:** An IS picks at most one vertex per triangle. To get size $m$, we pick exactly one per triangle = a 'satisfied literal' per clause. Edges between $x$ and $\\neg x$ ensure consistency. **Correctness:** Formula satisfiable $\\iff$ assignment exists $\\iff$ pick true literal in each clause $\\iff$ IS of size $m$ exists. **This pattern (clause gadgets + consistency edges) is the bedrock of NP-hardness reductions.**"
      },
      {
        front: "Reduction: Independent Set $\\leftrightarrow$ Clique",
        back: "Take complement graph $\\bar{G}$. $S$ is IS in $G$ $\\iff$ $S$ is clique in $\\bar{G}$. Free bidirectional reduction.",
        why: "**Why immediate:** $u, v$ are non-adjacent in $G$ iff they ARE adjacent in $\\bar{G}$. An IS in $G$ has no internal edges, which means in $\\bar{G}$ all internal edges are present — that's a clique. **Use this to pivot:** if a problem is more naturally reduced from clique but you only know IS reductions, just complement the graph."
      },
      {
        front: "Reduction: Independent Set $\\leftrightarrow$ Vertex Cover",
        back: "$S$ is IS in $G$ $\\iff$ $V \\setminus S$ is a vertex cover of $G$. So min VC $= n -$ max IS.",
        why: "**Why:** $S$ is IS means no edge has both endpoints in $S$, i.e., every edge has at least one endpoint outside $S$ — that's exactly the VC definition for $V \\setminus S$. **Use this:** any 'cover all edges' problem can be flipped to a 'pick mutually non-adjacent vertices' problem. The two are duals."
      },
      {
        front: "Reduction: 3-SAT $\\to$ Subset Sum",
        back: "For each variable $x_i$, two numbers (true and false versions) with digit pattern indicating which clauses it satisfies. Add slack numbers per clause. Target $T$ enforces 'each variable chosen once' + 'each clause has $\\geq 1$ true literal'.",
        why: "**Why digit-encoding works:** Use base $\\geq 4$ to avoid carries. Number $a_{i,T}$ has 1 in column $i$ and 1s in columns of clauses where $x_i$ appears positive. $a_{i,F}$ similar but for negated. Slack numbers per clause provide flexibility for $\\geq 1$ true literals. Target $T$ has 1 in each variable column (force exactly one choice) and 3 in each clause column. **You don't need to memorize the exact construction** — just remember the strategy: digit-encode choices, target enforces structure."
      },
      {
        front: "Reduction: Hamiltonian Cycle $\\to$ Hamiltonian Path",
        back: "Pick any vertex $v$. Split into $v_{\\text{in}}, v_{\\text{out}}$. Add new $s$ connected only to $v_{\\text{out}}$, and $t$ connected only to $v_{\\text{in}}$. $G$ has Ham cycle $\\iff$ $G'$ has $s$-$t$ Ham path.",
        why: "**Why this lets you trade between cycle and path:** A Ham cycle in $G$ visits $v$; splitting at $v$ gives a Ham path. The added $s, t$ pin down start and end; since they're only connected via the split $v$, any $s$-$t$ Ham path in $G'$ must enter $v_{\\text{in}}$, take $v$'s edges, exit $v_{\\text{out}}$. **Use this:** when a problem is more naturally about paths but you have a cycle reduction (or vice versa), this lets you convert."
      },
      {
        front: "Reduction: 1-in-3 SAT $\\to$ Minesweeper consistency (M2 Q18)",
        back: "**Variable gadget:** for each $x_i$, two hidden vertices ($x_i^T, x_i^F$) and one open vertex labeled 1 between them (forces exactly one mine = T or F). **Clause gadget:** for each clause $(a \\vee b \\vee c)$, an open vertex labeled 1 connected to the 'true' hidden vertices of the 3 literals (forces exactly one true).",
        why: "**Why 1-in-3 SAT specifically:** Minesweeper labels count adjacent mines exactly. A label-1 vertex adjacent to $k$ hidden vertices means **exactly one** is a mine. This matches 1-in-3 SAT's 'exactly one true' clause semantics, not 3-SAT's 'at least one true'. **For 3-SAT $\\to$ Minesweeper:** you'd need padding hidden vertices per clause to handle 'at least 1, at most 3', which is more complex. **This is M2 Q18.** Your error there was trying BFS as the reduction strategy — but BFS doesn't reduce 3-SAT to anything; you need a gadget construction."
      },
      {
        front: "Reduction: Hamiltonian Path $\\to$ Longest Common Path (general directed graphs with labels) — M2 Q21 part 2",
        back: "Set $G_1 = G_2 = G$, label every vertex with the same letter. A common path of length $n$ exists iff $G$ has a Hamiltonian path.",
        why: "**Why this works:** With all same labels, a 'common path' requires a path in $G_1$ and $G_2$ of equal length — and since $G_1 = G_2$, both just need to be paths in $G$. The maximum length is the longest path = Hamiltonian path length when one exists. **Forward:** Ham path in $G$ gives length-$n$ path in both copies. **Backward:** Common path of length $n$ requires both paths visit $n$ distinct vertices = Ham paths. **This is M2 Q21 part 2.**"
      },
      {
        front: "When picking a known NP-hard source problem, what are the four families to scan?",
        back: "1. **Hamiltonian Path/Cycle** — for 'visit all vertices'\n2. **3-SAT** — for constraint satisfaction with logical structure\n3. **Subset Sum** / Partition — for numerical 'sum to target'\n4. **Independent Set / Clique / Vertex Cover** — for 'pick subset with property'",
        why: "**Why these four:** Each is canonical for its structural pattern. When you see a problem, ask: does it involve traversing a graph fully (Ham), satisfying constraints (SAT), summing numbers (SS), or picking subsets with adjacency (IS/Clique/VC)? The matching family gives your source problem. **Plus a 5th:** 3-coloring for partitioning into classes. These cover ~90% of reductions you'd construct."
      },
    ],
  },
  truefalse: {
    name: "Graph Theory T/F",
    description: "Standard facts about MSTs, cuts, flows, paths",
    cards: [
      {
        front: "Cycle property of MST",
        back: "The HEAVIEST edge in any cycle is NEVER in the MST.",
        why: "**Why:** Suppose the heaviest edge $e$ in cycle $C$ is in MST $T$. Removing $e$ disconnects $T$ into two components. The cycle $C$ contains other edges crossing this cut (removing one edge from a cycle leaves a path between $e$'s endpoints). Pick any such edge $e'$ — by assumption $w(e') < w(e)$. Swap $e$ for $e'$: still spanning, still acyclic, lower weight. Contradicts $T$ being minimum. **Use this to identify edges that CAN'T be in MST.**"
      },
      {
        front: "Cut property of MST",
        back: "The LIGHTEST edge crossing ANY cut IS in some MST.",
        why: "**Why:** Suppose lightest edge $e$ crossing cut $(S, V \\setminus S)$ is not in MST $T$. Adding $e$ to $T$ creates a cycle. That cycle must cross the cut at least twice — so there's another edge $e'$ in the cycle crossing the cut. By assumption $w(e) \\leq w(e')$. Swap: remove $e'$, add $e$. Same spanning tree structure, weight $\\leq$ original. So a min spanning tree containing $e$ exists. **Use this to argue edges MUST be in MST.**"
      },
      {
        front: "T/F: With distinct edge weights, MST is unique.",
        back: "TRUE.",
        why: "**Why:** Suppose two distinct MSTs $T_1, T_2$. Consider the lightest edge $e$ in $T_1 \\setminus T_2$. Adding $e$ to $T_2$ creates a cycle; that cycle has an edge $e' \\in T_2 \\setminus T_1$. By cycle property in $T_2 + e$: $e'$ is heavier than $e$. By symmetric argument $e$ is heavier than $e'$. With distinct weights, contradiction. **With ties:** can have multiple MSTs."
      },
      {
        front: "M2 Q10: For any subset $E' \\subseteq E$, $T \\cap E'$ is a subset of some min spanning forest of $E'$.",
        back: "TRUE.",
        why: "**Why:** Apply the cut property locally. Each edge $e \\in T \\cap E'$ is in MST $T$ iff $e$ is the lightest edge crossing some cut in $G$. That same cut, restricted to $E'$, is still a cut in the subgraph $(V, E')$, and $e$ is still the lightest edge in $E'$ crossing it. So $e$ belongs to some min spanning forest of $(V, E')$. **Lesson:** MST membership is robust under removing edges that aren't in $T$."
      },
      {
        front: "M2 Q7: Local search MST (swap edges to reduce weight) outputs MST in polynomial time.",
        back: "TRUE.",
        why: "**Why:** Start with any spanning tree $T$. While there's $e \\in T$ and $f \\notin T$ such that $T - e + f$ is a tree and $w(f) < w(e)$, swap. Each swap strictly decreases total weight. Finitely many spanning trees, so terminates. The terminating tree has no improving swap, which is exactly MST optimality (cycle property holds locally). **This is essentially Kruskal/Prim in disguise.**"
      },
      {
        front: "M2 Q9: A DAG can have multiple distinct Hamiltonian paths.",
        back: "FALSE.",
        why: "**Why at most one Ham path in a DAG:** A Ham path visits all $n$ vertices in some order $v_1 \\to v_2 \\to \\cdots \\to v_n$. This order respects the DAG's topological order (edges go forward). If two distinct Ham paths existed, they'd both be topological orders, but consecutive vertices in a Ham path are connected by edges — so the order is uniquely determined. **Connection to HW7 Q2:** unique topological order $\\iff$ Hamiltonian path exists. A DAG has zero or one Ham path."
      },
      {
        front: "T/F: Every DAG has a sink (vertex with no outgoing edges).",
        back: "TRUE.",
        why: "**Why:** In any topological order $v_1, \\ldots, v_n$, the last vertex $v_n$ has no outgoing edges. **Equivalently:** suppose every vertex had an outgoing edge. Start at any vertex and follow outgoing edges; with finitely many vertices, you must revisit one — that's a cycle, contradicting DAG."
      },
      {
        front: "T/F: A DAG that is also a tournament has a unique topological order.",
        back: "TRUE.",
        why: "**Why:** A tournament has an edge between every pair. In a topological order, edges only go forward. So for any two vertices $u, v$, the edge between them determines their relative order. With every pair ordered, the topological order is uniquely determined — equivalently, the tournament IS a Hamiltonian path going through all vertices in topological order."
      },
      {
        front: "HW7 Q2: T/F: A DAG has unique topological order iff it has a Hamiltonian path.",
        back: "TRUE.",
        why: "**Why:** Unique topological order means no two vertices are 'incomparable' (free to swap). For every consecutive pair $v_i, v_{i+1}$ in the order, there must be an edge — otherwise we could swap them. So consecutive vertices are connected, giving a Hamiltonian path. **Conversely:** if a Ham path exists, the path order is the unique topological order."
      },
      {
        front: "T/F: Two edge-disjoint spanning trees $\\Rightarrow$ every $(s, t)$ min-cut $\\geq 2$.",
        back: "TRUE.",
        why: "**Why (Menger's theorem):** Each spanning tree provides one $s$-to-$t$ path. Edge-disjoint trees provide 2 edge-disjoint paths. By Menger (edge version), $k$ edge-disjoint paths $\\iff$ min cut $\\geq k$. So min cut $\\geq 2$. **General:** $k$ edge-disjoint spanning structures imply min cut $\\geq k$."
      },
      {
        front: "HW9 Q5: T/F: Min vertex degree $k$ $\\Rightarrow$ every $(s, t)$ min cut $\\geq k$.",
        back: "FALSE.",
        why: "**Why FALSE:** Min degree gives an UPPER bound on min cut, not a lower bound. The cut around a single vertex of degree $k$ has size $k$, so min cut $\\leq k$. **Counterexample:** two cliques of size 5, connected by a single edge. Every vertex has degree $\\geq 4$, but min cut between vertices in different cliques is 1. **Lesson:** local connectivity (degree) is weaker than global connectivity (min cut)."
      },
      {
        front: "HW9 Q3: T/F: $f_1$ is $(s,t)$-flow, $f_2$ is $(t, u)$-flow of same size. $f_1 + f_2$ is always a feasible $(s, u)$-flow.",
        back: "FALSE.",
        why: "**Why:** Flow conservation requires that at every internal vertex, in = out. At $t$: under $f_1$ it's a sink, under $f_2$ it's a source. Adding them: $|f_1|$ comes in, $|f_2|$ goes out. With $|f_1| = |f_2|$ (given), conservation at $t$ is fine. **But capacity constraints can fail:** $f_1$ might use edge $e$ at full capacity, and $f_2$ might also — summing exceeds capacity. That's the failure mode."
      },
      {
        front: "Max-flow min-cut theorem",
        back: "Max $(s,t)$-flow $=$ Min $(s,t)$-cut.",
        why: "**Why (LP duality intuition):** Max flow LP and min cut LP are duals. Constructively: any flow is at most any cut's capacity (every flow unit must cross every cut). Reverse: given max flow, the residual graph has no $s$-$t$ path, and the set reachable from $s$ in the residual graph defines a cut whose capacity equals the flow value. **Critical:** integer capacities $\\Rightarrow$ integer max flow exists, making max flow useful for matching, vertex cover, etc."
      },
      {
        front: "König's theorem",
        back: "In BIPARTITE graphs: Max matching $=$ Min vertex cover.",
        why: "**Why bipartite-only:** In general graphs, min VC can be much larger than max matching (e.g., odd cycles: VC needs $\\lceil n/2 \\rceil$ but matching is at most $\\lfloor n/2 \\rfloor$). The bipartite case has clean LP duality: matching LP and VC LP are duals, and bipartiteness ensures integral optima. **Use:** when proving bounds about bipartite graphs, switch between matching and VC freely."
      },
      {
        front: "Hall's theorem",
        back: "Bipartite $G = (L \\cup R, E)$ has a matching saturating $L$ $\\iff$ for every $S \\subseteq L$, $|N(S)| \\geq |S|$.",
        why: "**Why necessary:** if $|N(S)| < |S|$, can't match all of $S$ to distinct neighbors. **Why sufficient:** by max-flow argument or König duality. **Use:** existence proofs for matchings — if you can verify Hall's condition, a matching exists, no construction needed."
      },
    ],
  },
  amortized: {
    name: "Amortized Analysis",
    description: "Lectures 19, 24 — three methods + push-relabel",
    cards: [
      {
        front: "What are the three methods of amortized analysis, and when do you use each?",
        back: "1. **Aggregate:** Total cost $/$ $n$ operations. Use when sum is easy.\n2. **Accounting (banker's):** Charge each op a fixed amortized cost; cheap ops bank credits, expensive ops spend them. Use when 'cheapness' creates 'expensive potential'.\n3. **Potential:** Define $\\Phi(\\text{state}) \\geq 0$, $\\Phi(\\text{initial}) = 0$. Amortized cost $=$ actual $+ \\Delta\\Phi$.",
        why: "**Why three methods:** They give the same bounds when correct, but each is more natural for different structures. **Aggregate** is best when you can directly bound total cost. **Accounting** gives explicit physical intuition (credits stored 'on' data structure elements). **Potential** is most flexible — works for complex scenarios (Fibonacci heaps, splay trees) where credits aren't easily localized. **Key invariant:** total credits/potential $\\geq 0$ always, so amortized total $\\geq$ actual total."
      },
      {
        front: "Binary counter with $n$ increments. Amortized cost per increment?",
        back: "$O(1)$ amortized.",
        why: "**Why:** Bit $i$ flips once every $2^i$ increments. Over $n$ increments: bit 0 flips $n$ times, bit 1 flips $n/2$ times, ..., bit $i$ flips $n/2^i$ times. Total flips: $\\sum_{i=0}^{\\log n} n/2^i = n(1 + 1/2 + 1/4 + \\cdots) < 2n$. Amortized: $2n / n = 2 = O(1)$. **Potential method:** $\\Phi$ = number of 1-bits. Increment that flips $k$ trailing 1s actually costs $k+1$, but $\\Delta\\Phi = 1 - k$, so amortized = $k + 1 + 1 - k = 2$."
      },
      {
        front: "Dynamic array doubling. Amortized cost of insert?",
        back: "$O(1)$ amortized.",
        why: "**Why (accounting):** Charge 3 per insert. 1 token pays for the actual insert. The other 2 are stored 'on' the new element: 1 pays for moving this element when next resize happens, 1 pays for moving an older element. Each element accumulates the credit needed for its eventual move. **Why (potential):** $\\Phi = 2 \\cdot \\text{size} - \\text{capacity}$. Normal insert: actual = 1, $\\Delta\\Phi = 2$, amortized = 3. Resize insert: actual = $\\text{size} + 1$, $\\Delta\\Phi = 2 - \\text{size}$, amortized = 3."
      },
      {
        front: "Stack with push, pop, multipop$(k)$ that pops $\\min(k, \\text{size})$ elements. Amortized cost of multipop?",
        back: "$O(1)$ amortized per operation.",
        why: "**Why:** Each element is pushed once and popped at most once across the entire sequence. Total work over $n$ operations is $\\leq 2n$ (each element contributes at most 2: push + pop). Amortized = $2n / n = O(1)$. **Lesson:** even though a single multipop can cost $O(n)$, the cost is paid for by previous pushes."
      },
      {
        front: "Push-relabel max flow algorithm — total runtime?",
        back: "$O(n^3)$ for FIFO selection, $O(n^2 m)$ for generic.",
        why: "**Why (key bounds):** \n• **Relabel ops:** Each vertex's height monotonically increases up to $2n - 1$. Total relabels $\\leq 2n \\cdot n = O(n^2)$.\n• **Saturating pushes:** Edge $(u, v)$ gets a saturating push when filled. Between two on the same edge, both $u$ and $v$ must relabel. Total saturating pushes = $O(mn)$.\n• **Non-saturating pushes:** $O(n^3)$ for FIFO, $O(n^2 m)$ for generic.\n\nDominating term is non-saturating pushes."
      },
      {
        front: "Why is the height of a vertex in push-relabel bounded by $2n - 1$?",
        back: "Because of the algorithm's invariant: $h(s) = n$, $h(t) = 0$, and for residual edge $(u, v)$, $h(u) \\leq h(v) + 1$.",
        why: "**Why $2n - 1$:** A vertex $v$ with positive excess can find a path back to $s$ in the residual graph (because the flow to $v$ originated from $s$). That path has length $\\leq n - 1$. Along the path, heights drop by at most 1 per edge. So $h(v) \\leq h(s) + (n - 1) = 2n - 1$. **Why this is the key bound:** total height increase = $O(n^2)$, dominating cost analysis."
      },
      {
        front: "HW10 Q1.1: $f(k) = $ largest $i$ such that $2^i \\mid k$. Amortized over $n$ operations?",
        back: "$O(1)$ amortized.",
        why: "**Why:** Sum of $\\nu_2(k)$ for $k = 1, \\ldots, n$. Number of $k$ with $\\nu_2(k) = i$ is roughly $n/2^{i+1}$, contributing $i \\cdot n/2^{i+1}$. Total: $n \\sum_i i/2^{i+1} = O(n)$ (using $\\sum i/2^i = 2$). Amortized: $O(n)/n = O(1)$. **General fact:** $\\sum_{k=1}^n \\nu_2(k) = n - s_2(n)$ where $s_2$ is binary digit sum, so $\\Theta(n)$."
      },
      {
        front: "HW10 Q1.3: $f(k) = k$ if $k$ is a perfect square, else 1. Amortized over $n$ operations?",
        back: "$O(\\sqrt{n})$ amortized.",
        why: "**Why:** Total cost: $\\sum_{j=1}^{\\lfloor\\sqrt{n}\\rfloor} j^2$ (for perfect-square ops) $+ (n - \\lfloor\\sqrt{n}\\rfloor)$ (for the rest). First sum: $\\Theta(n^{3/2})$. Second: $\\Theta(n)$. Total: $\\Theta(n^{3/2})$. Amortized $= n^{3/2}/n = \\Theta(\\sqrt{n})$."
      },
      {
        front: "HW10 Q1.4: $f(k) = $ length of path in BST from node $k - 1$ to node $k$. Amortized?",
        back: "$O(1)$ amortized.",
        why: "**Why:** An in-order traversal visits nodes in order $0, 1, \\ldots, n$. Total cost of stepping consecutively from 0 to $n$ equals the cost of a full in-order traversal, which traverses each tree edge at most twice. Total: $O(n)$. Amortized: $O(1)$. **Key insight:** consecutive operations 'reuse' the structure of the tree path."
      },
    ],
  },
  randomization: {
    name: "Randomization",
    description: "Lectures 20, 22, 23 — quicksort, hashing, rounding",
    cards: [
      {
        front: "Linearity of expectation",
        back: "$E[\\sum_i X_i] = \\sum_i E[X_i]$, ALWAYS — even when $X_i$ are dependent.",
        why: "**Why this is so powerful:** Most probabilistic claims about counts can be proven by writing the count as $\\sum$ indicators. $E[\\text{indicator}] = P(\\text{event})$, so $E[\\text{count}] = \\sum P(\\text{event})$. **Why no independence needed:** the proof is just by linearity of integration/summation — $\\int (X + Y) = \\int X + \\int Y$ regardless of correlation. **Compare to variance:** $\\text{Var}(\\sum X_i) = \\sum \\text{Var}(X_i)$ ONLY when independent."
      },
      {
        front: "Expected runtime of randomized quicksort?",
        back: "$O(n \\log n)$ expected.",
        why: "**Why:** Define $X_{ij} = 1$ if elements at ranks $i, j$ are compared. Total comparisons $= \\sum_{i<j} X_{ij}$. By linearity, $E[\\text{comparisons}] = \\sum_{i<j} P(X_{ij} = 1)$. **Key claim:** $i$ and $j$ are compared iff one of them is the FIRST pivot chosen from the range $[i, j]$. Probability $= 2/(j - i + 1)$. Total: $\\sum_{i<j} 2/(j-i+1) \\approx 2n H_n = \\Theta(n \\log n)$."
      },
      {
        front: "Expected runtime of randomized quickselect (find $k$-th smallest)?",
        back: "$O(n)$ expected.",
        why: "**Why:** With random pivot, the partition is balanced 'on average'. Recurrence: $T(n) = T(\\text{larger half}) + O(n)$, where larger half has expected size $\\leq 3n/4$. So $E[T(n)] \\leq E[T(3n/4)] + O(n)$, solving to $O(n)$. **Key intuition:** even in bad cases, you make progress; the geometric decay of expected subproblem size dominates."
      },
      {
        front: "Universal hash family — definition",
        back: "$\\mathcal{H}$ is universal if for any distinct $x, y$: $\\Pr_{h \\sim \\mathcal{H}}[h(x) = h(y)] \\leq 1/m$ where $m$ is table size.",
        why: "**Why this matters:** With a universal hash family, expected collisions for one item among $n$ stored items is $\\leq n/m$. If $m = \\Theta(n)$, expected lookup is $O(1)$ for any input — even adversarial (the randomness over $h$ defends against worst-case inputs). **Compare to non-universal hashing:** an adversary picks inputs that all collide, lookup degrades to $\\Theta(n)$."
      },
      {
        front: "Standard universal hash family construction",
        back: "$h(x) = ((ax + b) \\bmod p) \\bmod m$, where $p > $ universe size is prime, $a \\in \\{1, \\ldots, p-1\\}$ random, $b \\in \\{0, \\ldots, p-1\\}$ random.",
        why: "**Why this works:** For distinct $x, y$, the value $(ax + b) \\bmod p$ is uniformly distributed over $\\{0, \\ldots, p-1\\}$ (over random $a, b$). Modding by $m$ keeps collision probability close to $1/m$ (small error from $p$ not being a multiple of $m$). **Linearity is key** — the function is affine, so two distinct inputs give nearly independent values."
      },
      {
        front: "Misra-Gries heavy hitters algorithm",
        back: "Maintain $k - 1$ counters. For each item $x$ in stream:\n• if $x$ has counter, increment\n• else if any counter is 0, start it for $x$\n• else decrement all counters\n\nAfter pass, any item appearing $> n/k$ times is among the tracked.",
        why: "**Why this works:** The 'decrement all' rule is key. Whenever we decrement, we 'cancel' one occurrence of $x$ against $k - 1$ other items. So an item $y$ appearing $> n/k$ times can lose at most $\\lfloor n/k \\rfloor$ counts to cancellation, but has more occurrences — counter ends positive. **Storage:** $O(k)$ counters. **Pass 1 finds candidates; pass 2 confirms exact counts.**"
      },
      {
        front: "Set Cover via randomized rounding — approximation guarantee?",
        back: "$O(\\log n)$ approximation in expectation.",
        why: "**Why:** Solve LP relaxation: $\\min \\sum_S x_S$ s.t. $\\sum_{S \\ni e} x_S \\geq 1$, $x_S \\in [0, 1]$. Round: include $S$ with probability $\\min(1, c \\log n \\cdot x_S)$. Expected cost: $c \\log n \\cdot \\text{LP} \\leq c \\log n \\cdot \\text{OPT}$. Probability element $e$ uncovered: $\\leq e^{-c \\log n} = n^{-c}$. By union bound, all elements covered w.h.p. **Result:** $O(\\log n)$-approximation, matching greedy."
      },
      {
        front: "MAX-3SAT random assignment guarantee",
        back: "Each clause satisfied with probability $1 - 2^{-3} = 7/8$. So $E[\\text{satisfied}] = 7m/8$, giving a $7/8$-approximation.",
        why: "**Why:** A 3-clause $(\\ell_1 \\vee \\ell_2 \\vee \\ell_3)$ is FALSE only when all three literals are false. Each false with probability $1/2$, independent (literals over distinct variables). $P(\\text{clause false}) = (1/2)^3 = 1/8$, so $P(\\text{satisfied}) = 7/8$. By linearity: $E[\\text{satisfied}] = 7m/8$. **Surprising:** an algorithm that just flips coins gets within $7/8$ of optimal — and Håstad showed $7/8 + \\epsilon$ is NP-hard for any $\\epsilon > 0$, so this is essentially tight."
      },
      {
        front: "MAX-SAT (general clause sizes), random assignment guarantee",
        back: "Each clause of size $k$ satisfied with probability $1 - 2^{-k} \\geq 1/2$. Overall $\\geq 1/2$-approximation.",
        why: "**Why $\\geq 1/2$:** Worst case is unit clauses ($k = 1$): probability $= 1/2$. For $k \\geq 2$: $\\geq 3/4$. So $E[\\text{satisfied}] \\geq m/2 \\geq \\text{OPT}/2$. **Better algorithms exist** (Goemans-Williamson via SDP gives $0.878$), but the simple coin-flip gives $1/2$-approximation 'for free'."
      },
      {
        front: "HW10 Q3: Random tournament on 6 vertices. Expected number of directed triangles?",
        back: "$E = \\binom{6}{3} \\cdot \\frac{1}{4} = 20 \\cdot \\frac{1}{4} = 5$",
        why: "**Why:** For each triple $\\{u, v, w\\}$, there are $2^3 = 8$ ways to orient the 3 edges. Of these, 2 form directed 3-cycles (clockwise and counter-clockwise). $P(\\text{triangle}) = 2/8 = 1/4$. By linearity over $\\binom{6}{3} = 20$ triples: $E = 20 \\cdot 1/4 = 5$."
      },
      {
        front: "HW10 Q4: Random graph $G(8, 1/2)$. Expected number of vertices with degree $\\geq 4$?",
        back: "$E = 8 \\cdot \\frac{1}{2} = 4$",
        why: "**Why:** Each vertex has 7 potential edges, each independently present with probability $1/2$. Degree $\\sim \\text{Binomial}(7, 1/2)$. $P(\\text{deg} \\geq 4) = (\\binom{7}{4} + \\binom{7}{5} + \\binom{7}{6} + \\binom{7}{7})/2^7 = 64/128 = 1/2$. **Why exactly $1/2$:** by symmetry, $P(\\text{Binomial}(7, 1/2) \\geq 4) = P(\\text{Binomial}(7, 1/2) \\leq 3)$, and these partition the probability space. By linearity: $E = 8 \\cdot 1/2 = 4$."
      },
      {
        front: "Expected number of fair coin flips until $k$ heads?",
        back: "$2k$",
        why: "**Why:** $E[\\text{flips for 1 head}] = 1/p = 2$ (geometric with $p = 1/2$). Total flips for $k$ heads is the sum of $k$ independent geometric RVs, each with expectation 2. By linearity: $E = 2k$. **General:** geometric with success probability $p$ has mean $1/p$; $k$ successes need expected $k/p$ trials."
      },
    ],
  },
  matchings: {
    name: "Priority Queues, Union-Find, Matchings",
    description: "Lectures 21, 25",
    cards: [
      {
        front: "Union-Find with rank + path compression — amortized cost per operation?",
        back: "$O(\\alpha(n))$ amortized, where $\\alpha$ is the inverse Ackermann function (effectively constant).",
        why: "**Why $\\alpha(n)$ is essentially $O(1)$:** $\\alpha(n) \\leq 4$ for any $n \\leq 2^{2^{2^{16}}}$ (an astronomically large number). For all practical $n$, you can treat union-find as $O(1)$ per operation. **The proof is brutal** (Tarjan, 1975) — uses a sophisticated potential function based on tree structure. **Without rank or compression:** $O(\\log n)$. **Without either:** $O(n)$ worst case."
      },
      {
        front: "Binary heap operation costs",
        back: "Insert: $O(\\log n)$\nDelete-min: $O(\\log n)$\nDecrease-key: $O(\\log n)$\nBuild-heap (from $n$ elements): $O(n)$",
        why: "**Why log $n$ for most ops:** A binary heap is a complete binary tree of height $\\log n$. Insert/delete-min restore heap property by sifting along a root-to-leaf path. **Why build-heap is $O(n)$ not $O(n \\log n)$:** sift from leaf level up. Most elements are near leaves (need little sifting); few are near root. $\\sum_{h=0}^{\\log n} 2^{\\log n - h} \\cdot h = O(n)$."
      },
      {
        front: "Fibonacci heap operation costs",
        back: "Insert: $O(1)$\nDecrease-key: $O(1)$ amortized $\\leftarrow$ headline\nDelete-min: $O(\\log n)$ amortized\nMerge: $O(1)$",
        why: "**Why decrease-key is $O(1)$ amortized:** Fibonacci heap delays cleanup work. When you decrease a key, just cut the node and add to root list (cheap). The cost is paid later in delete-min consolidation. Potential function: $\\Phi = (\\text{trees}) + 2(\\text{marked nodes})$. **Why this matters:** Dijkstra has $m$ decrease-keys and $n$ delete-mins. With Fib heap: $O(m + n \\log n)$, beating binary heap's $O((m + n) \\log n)$ for dense graphs."
      },
      {
        front: "Bipartite matching via max flow — construction",
        back: "Build network: $s \\to L \\to R \\to t$, all edge capacities $= 1$. Max integer flow $=$ max bipartite matching.",
        why: "**Why this works:** Each unit of flow $s \\to \\ell \\to r \\to t$ corresponds to matching edge $(\\ell, r)$. Capacity-1 edges enforce that each vertex is matched at most once. Integer flow theorem (max flow with integer caps yields integer max flow) ensures we get a valid matching, not fractional. **Runtime with Hopcroft-Karp:** $O(m\\sqrt{n})$. **With basic Ford-Fulkerson:** $O(mn)$ (each aug path adds 1 to matching, $n/2$ paths max)."
      },
      {
        front: "König's theorem (bipartite-only)",
        back: "In bipartite graphs: max matching $=$ min vertex cover.",
        why: "**Why bipartite:** LP relaxations of matching and VC are duals. In bipartite graphs, the LP optimum is integral (matching matrix is totally unimodular), so LP duality gives integer duality. **Use:** when proving bounds about bipartite graphs, switch between matching and VC freely. Fails in general graphs (e.g., triangle: max matching $= 1$, min VC $= 2$)."
      },
      {
        front: "Hall's theorem",
        back: "Bipartite $G = (L \\cup R, E)$ has a matching saturating all of $L$ iff for every $S \\subseteq L$, $|N(S)| \\geq |S|$.",
        why: "**Why necessary:** If $|N(S)| < |S|$, you can't match everyone in $S$ to distinct neighbors. **Why sufficient:** by max-flow argument or König duality. Equivalently, defect version: max unmatched $= \\max_S (|S| - |N(S)|)$ over $S \\subseteq L$. **Use:** existence proofs for matchings — verify Hall's condition, no construction needed."
      },
      {
        front: "General (non-bipartite) maximum matching algorithm",
        back: "Edmonds' blossom algorithm: $O(n^3)$ or $O(mn^2)$.",
        why: "**Why harder than bipartite:** odd cycles ('blossoms') break the augmenting-path structure used in bipartite matching. Edmonds' insight: contract blossoms when found, recurse, then expand. The contraction handles parity issues. **You probably won't be asked to implement this**, but know the runtime and that 'blossoms = odd cycles handled by contraction'."
      },
      {
        front: "Hungarian algorithm — what does it solve, in what time?",
        back: "Maximum/minimum weight perfect bipartite matching: $O(n^3)$.",
        why: "**Why $n^3$:** Combine bipartite matching ($n^2$) with weight tracking. Maintain dual variables and do $n$ rounds of finding augmenting paths in tight subgraph + dual updates. Each round is $O(n^2)$. **Use:** assignment problem (assign $n$ workers to $n$ jobs minimizing cost). Beats running max-flow with weighted edges."
      },
    ],
  },
  satvariants: {
    name: "SAT Variants",
    description: "Which variants are P, which are NP-hard",
    cards: [
      {
        front: "$k$-variable SAT (formula has at most $k$ variables, $k$ FIXED)",
        back: "POLYNOMIAL.",
        why: "**Why:** Try all $2^k$ truth assignments, evaluate the formula for each (each evaluation is $O(|\\text{formula}|)$). Total: $O(2^k \\cdot |\\text{formula}|)$, polynomial in input size since $k$ is fixed. **The catch:** if $k$ scales with input ($k$ part of input), this becomes exponential, hence NP-hard. **Lesson:** 'fixed $k$' versions of NP-hard problems are often easy."
      },
      {
        front: "DNF-SAT (disjunctive normal form)",
        back: "POLYNOMIAL.",
        why: "**Why:** A DNF formula is $C_1 \\vee C_2 \\vee \\cdots \\vee C_m$ where each $C_i$ is a conjunction of literals. The whole formula is true iff some clause $C_i$ is satisfiable. A clause $C_i$ is satisfiable iff it has no internal contradiction (no variable $x$ appears as both $x$ and $\\neg x$). Just scan each clause: linear time. **Compare to CNF-SAT (regular SAT):** CNF requires all clauses simultaneously satisfiable, which is hard. DNF requires just one — easy."
      },
      {
        front: "Opposite-SAT (every clause must be FALSE)",
        back: "POLYNOMIAL.",
        why: "**Why:** Each clause is a disjunction. To make $\\ell_1 \\vee \\ell_2 \\vee \\cdots$ false, every literal must be false. If any clause contains both $x$ and $\\neg x$, impossible. Otherwise, set all variables to make all literals false. If any variable has conflicting requirements, unsatisfiable; else we have an assignment. Linear scan."
      },
      {
        front: "2-SAT",
        back: "POLYNOMIAL: $O(m + n)$.",
        why: "**Why poly while 3-SAT is NP-hard:** A 2-clause $(\\ell_1 \\vee \\ell_2)$ is equivalent to two implications $\\neg\\ell_1 \\to \\ell_2$ and $\\neg\\ell_2 \\to \\ell_1$. Build implication graph; formula is satisfiable iff no variable $x$ is in the same SCC as $\\neg x$. SCC computation is linear. **The depth of complexity:** with 2 literals per clause, satisfaction is graph reachability; with 3+, the structure is rich enough to encode arbitrary logic, jumping to NP-hard."
      },
      {
        front: "3-SAT",
        back: "NP-HARD.",
        why: "**Why:** This is the canonical NP-complete problem. Cook-Levin theorem proves general SAT is NP-complete; reducing from SAT to 3-SAT preserves hardness (each clause of size $k > 3$ can be split into a chain of 3-clauses with auxiliary variables). **Use:** 3-SAT is the most common source of reductions because its clause-variable structure maps cleanly to many other problems."
      },
      {
        front: "Max 2-SAT (maximize # satisfied clauses)",
        back: "NP-HARD.",
        why: "**Why hard despite 2-SAT being easy:** 2-SAT decision (is some assignment satisfying ALL clauses?) is in P. Max 2-SAT (find assignment satisfying as many clauses as possible) is NP-hard. **The asymmetry:** decision = 'all or nothing' question; optimization = 'best you can do' question. Optimization can be much harder. **Reduction:** from MAX-CUT, which is NP-hard."
      },
      {
        front: "Not-all-equal SAT (NAE-SAT)",
        back: "NP-HARD.",
        why: "**Why:** Each clause must have at least one true AND at least one false literal (so not all literals equal). Reduce 3-SAT $\\to$ NAE-3SAT by: for each 3-clause $(a \\vee b \\vee c)$, replace with $(a \\vee b \\vee z) \\wedge (\\neg z \\vee c \\vee s)$ where $z, s$ are auxiliary. Force $s$ to always be false. **Use:** NAE structure can simplify some reductions because it's more 'symmetric' than ordinary SAT."
      },
      {
        front: "1-in-3 SAT",
        back: "NP-HARD.",
        why: "**Why:** Each clause requires exactly one true literal. NP-hard via reduction from 3-SAT. **Often the cleanest source for graph-construction reductions** — the 'exactly one' semantics maps naturally to 'pick one option per clause' constructions (e.g., Minesweeper, exact cover problems)."
      },
      {
        front: "Planar 3-SAT",
        back: "NP-HARD.",
        why: "**Why:** Even with the strong restriction that the variable-clause incidence graph is planar, 3-SAT remains NP-hard. **Use:** when proving NP-hardness for problems on planar graphs (planar TSP, planar coloring), Planar 3-SAT is your source."
      },
      {
        front: "M1 Q15: Write $x \\equiv y$ in CNF (you got WRONG)",
        back: "$(x \\vee \\neg y) \\wedge (\\neg x \\vee y)$",
        why: "**Why:** $x \\equiv y$ is true when $x = y$. Equivalently: $(x \\to y) \\wedge (y \\to x) = (\\neg x \\vee y) \\wedge (\\neg y \\vee x)$. CNF means ANDs of ORs. **Your error:** you wrote $(x \\wedge y) \\vee (\\neg x \\wedge \\neg y)$, which is **DNF** (ORs of ANDs), not CNF. The two formulas are logically equivalent but in different normal forms — the question asked for CNF specifically."
      },
    ],
  },
  flowcuts: {
    name: "Flow, Cuts, and Matchings",
    description: "Max-flow min-cut, residual graphs, the duality framework",
    cards: [
      {
        front: "Definition: a flow network",
        back: "Directed graph $G = (V, E)$ with source $s$, sink $t$, and capacities $c(e) \\geq 0$ on each edge.",
        why: "**Mental model:** edges are pipes with maximum throughput. Source produces commodity, sink consumes it, intermediate vertices route it. **Why directed:** capacity constraints are directional in the formal model. For undirected graphs, replace each edge with two directed edges of the same capacity."
      },
      {
        front: "Definition: a flow",
        back: "Function $f: E \\to \\mathbb{R}_{\\geq 0}$ satisfying:\n1. **Capacity:** $f(e) \\leq c(e)$ for every edge.\n2. **Conservation:** for every $v \\neq s, t$: $\\sum_{(u,v)} f(u, v) = \\sum_{(v,w)} f(v, w)$ (in = out).\n\nValue $|f|$ = net flow leaving $s$ = net flow entering $t$.",
        why: "**Why these constraints:** capacity says the pipe physically can't hold more; conservation says intermediate vertices don't store or create commodity. Together they guarantee the flow makes physical sense. **Why $|f|_{\\text{out of }s} = |f|_{\\text{into }t}$:** sum conservation over all internal vertices: in-edges and out-edges cancel except those touching $s$ or $t$."
      },
      {
        front: "Definition: an $(s, t)$-cut and its capacity",
        back: "Cut: partition $V = S \\cup T$ with $s \\in S$, $t \\in T$.\nCapacity: $c(S, T) = \\sum_{(u,v) \\in E,\\, u \\in S,\\, v \\in T} c(u, v)$.\n\nNote: only $S \\to T$ edges count, not $T \\to S$.",
        why: "**Why cut capacity is asymmetric:** in directed graphs, an edge $T \\to S$ doesn't help you go from $s$ to $t$, so it doesn't contribute to the bottleneck. Only $S \\to T$ edges block the flow. **Mental model:** to disconnect $s$ from $t$, you'd need to remove (or saturate) every $S \\to T$ edge — total capacity is the cost."
      },
      {
        front: "Max-flow min-cut theorem",
        back: "$\\max |f| = \\min c(S, T)$. Maximum flow value equals minimum cut capacity.",
        why: "**Why max flow $\\leq$ min cut (easy direction):** every unit of flow from $s$ to $t$ must cross every cut. So $|f| \\leq c(S, T)$ for any flow $f$ and cut $(S, T)$. **Why max flow $\\geq$ min cut (deeper):** at max flow, there's no augmenting path in the residual graph. Let $S$ = vertices reachable from $s$ in $G_f$. Every $S \\to T$ edge in $G$ is saturated (else it'd be in $G_f$). So $|f^*| = c(S, T)$. **This duality is the foundation of half of combinatorial optimization.**"
      },
      {
        front: "Residual graph $G_f$",
        back: "For each edge $(u, v) \\in E$:\n• If $f(u, v) < c(u, v)$: forward residual edge $(u, v)$ with capacity $c(u, v) - f(u, v)$.\n• If $f(u, v) > 0$: backward residual edge $(v, u)$ with capacity $f(u, v)$.",
        why: "**Why backward edges:** they let you 'undo' previously committed flow when a better route is discovered. Without them, Ford-Fulkerson could get stuck at a non-max flow. **Mental model:** you can think of pushing flow backward along a saturated edge as 'rerouting' some of the existing flow elsewhere. **An augmenting path:** any $s$-$t$ path in $G_f$. The min residual capacity along the path is how much more flow you can push."
      },
      {
        front: "Ford-Fulkerson algorithm",
        back: "Repeat: find augmenting path in $G_f$, push max flow along it (= min residual capacity), update flow. Stop when no augmenting path exists.",
        why: "**Why correct:** when no augmenting path exists in $G_f$, the set $S$ of $s$-reachable vertices defines a cut whose capacity equals the current flow. By the max-flow min-cut bound, this is optimal. **Runtime caveat:** with integer capacities, $O(m \\cdot \\lambda)$ where $\\lambda$ is max flow value. With real capacities or arbitrary path choice, can fail to terminate. **Use Edmonds-Karp instead for guaranteed polynomial bound.**"
      },
      {
        front: "Edmonds-Karp / shortest augmenting paths",
        back: "Same as Ford-Fulkerson, but always pick the shortest augmenting path (fewest edges) using BFS. Runtime $O(m^2 n)$ regardless of capacity values.",
        why: "**Why this works:** the shortest-augmenting-path length is monotonically non-decreasing over iterations (proven via residual graph distances). Each edge can saturate at most $O(n)$ times before the path length increases past it. Total saturations: $O(mn)$. Each BFS: $O(m)$. Total: $O(m^2 n)$. **Why care about real capacities:** Ford-Fulkerson with arbitrary paths can take infinite iterations on irrational capacities; Edmonds-Karp's polynomial bound doesn't depend on capacity values."
      },
      {
        front: "Bipartite matching via max flow — full reduction",
        back: "Build network: $s \\to L$ (cap 1) $\\to R \\to t$ (cap 1). Original edges $L \\to R$ with capacity 1. Compute max integer flow.\n\nMax matching = max flow.",
        why: "**Why each unit of flow = one matching edge:** an integral flow of value $k$ uses $k$ paths $s \\to \\ell_i \\to r_i \\to t$. The capacity-1 edges $s \\to \\ell_i$ ensure each $\\ell_i$ is used at most once; same for $r_i \\to t$. So the $\\ell_i \\to r_i$ edges form a matching. **Why integer flow exists:** max flow with integer capacities has an integer optimum (Ford-Fulkerson terminates with integer values). **Runtime:** $O(mn)$ basic, $O(m\\sqrt{n})$ Hopcroft-Karp."
      },
      {
        front: "Min cut formulation: when does a problem reduce to min cut?",
        back: "When you have:\n• A **two-sided partition** problem (some items go to side $A$, others to side $B$)\n• **Hard preassignments** for some items (these stay on their assigned side, no exceptions)\n• **Pairwise penalties** for splitting friends/dependencies across sides\n\nMin cut: source = side $A$, sink = side $B$, $\\infty$ edges for preassignments, capacity-$w$ edges for pairwise penalties of weight $w$.",
        why: "**Why this works:** the min $(s, t)$-cut partitions vertices into $S$ (side $A$) and $T$ (side $B$). Infinity capacities prevent the cut from breaking preassignments. Capacity-$w$ edges contribute $w$ to the cut iff exactly one endpoint is on each side = exactly when the pair is split. So min cut = min total split penalty. **This is M2 Q20 (Grading), which you marked NP-hard.** It's a min cut problem in disguise."
      },
      {
        front: "Project selection / closure problem",
        back: "Given items with profits/losses and dependencies ('to take $A$ you must take $B$'), find maximum-profit subset. Reduce to min cut: source $s \\to$ profitable items (cap = profit), unprofitable items $\\to t$ (cap = |loss|), dependencies as $\\infty$ edges.",
        why: "**Why this works:** min cut = total profit minus actual profit. Vertices on $s$-side = items we take. $\\infty$ dependency edges ensure we can't take $A$ without $B$ (else cut would include the $\\infty$ edge). **Use case:** classic 'pick a subset with constraints' problem when constraints are pairwise implications."
      },
      {
        front: "Menger's theorem (edge version)",
        back: "In any graph, max number of edge-disjoint $s$-$t$ paths = min $s$-$t$ edge cut.",
        why: "**Why:** apply max-flow min-cut with all unit capacities. Integer max flow with capacity 1 = number of edge-disjoint paths (each unit takes a distinct edge-set). Min cut = number of edges to remove to disconnect $s$ from $t$. **Vertex version:** max vertex-disjoint paths = min vertex cut, with the modification of splitting each vertex into two (one for incoming, one for outgoing, capacity-1 edge between)."
      },
      {
        front: "Konig's theorem (bipartite-only)",
        back: "In bipartite graphs: **max matching = min vertex cover**.",
        why: "**Why bipartite:** the matching LP and vertex cover LP are duals. In bipartite graphs, the matching constraint matrix is totally unimodular, so the LP optimum is integral. So integer matching = integer VC by LP duality. **In general graphs this fails:** triangle has max matching = 1 but min VC = 2. **Use:** any 'cover edges with vertices' or 'pick max non-conflicting edges' problem on bipartite graphs has both interpretations available."
      },
      {
        front: "Hall's theorem",
        back: "Bipartite graph $G = (L \\cup R, E)$ has a matching saturating all of $L$ iff for every $S \\subseteq L$, $|N(S)| \\geq |S|$.",
        why: "**Why necessary:** if $|N(S)| < |S|$, you can't match all of $S$ to distinct neighbors — pigeonhole. **Why sufficient:** by max-flow argument. If no saturating matching exists, max flow $< |L|$, so min cut $< |L|$. The min cut has form $(L \\setminus A) \\cup B$ for some $A \\subseteq L$, $B \\subseteq R$ with $B \\supseteq N(A)$. Cut size $= |L \\setminus A| + |B| \\geq |L \\setminus A| + |N(A)|$. For this to be $< |L|$, need $|N(A)| < |A|$. **Use:** existence proofs without construction."
      },
      {
        front: "Max cut vs min cut — why complexity differs",
        back: "**Min $(s, t)$-cut:** specific source/sink, polynomial via max-flow. **Max cut:** partition $V$ to maximize crossing edges, NP-hard.",
        why: "**Why min cut is easy:** max-flow min-cut duality, LP integrality. **Why max cut is hard:** reduces from NAE-3SAT. No designated terminals = no LP duality with a tractable dual. **Approximation:** random partition gives $1/2$-approximation in expectation (each edge cut with prob $1/2$). Goemans-Williamson SDP gives $0.878$, which is tight under Unique Games Conjecture. **Lesson:** 'cut' in problem name doesn't determine complexity — look for source/sink (P) vs free partition (often NP-hard)."
      },
      {
        front: "Multicommodity flow — what is it and why is it harder?",
        back: "Multiple source-sink pairs $(s_1, t_1), \\ldots, (s_k, t_k)$ with demands. Pack flows for all simultaneously sharing edge capacities. Decision version is NP-hard (with integer demands).",
        why: "**Why max-flow min-cut breaks:** with one commodity, max flow = min cut. With multiple, the LP is still polynomial, but integer multicommodity flow is NP-hard. The 'cut' notion doesn't generalize cleanly. **Example failure of duality:** there exist instances where max integer multi-flow $\\neq$ min cut in the natural extended sense. **Use:** routing telecom demand, multi-source-sink scheduling. Approximations exist via LP rounding."
      },
      {
        front: "When to reach for max-flow / min-cut on an exam",
        back: "Signals:\n• 'minimize broken pairs / split connections'\n• 'maximize matched pairs'\n• 'how many vertex/edge-disjoint paths'\n• 'pick subset with pairwise constraints'\n• 'partition with hard preassignments + soft preferences'",
        why: "**The unifying signal:** problems involving **two-sided structure + capacities/counts on links between sides**. Bipartite matching (left and right), min cut (source side and sink side), project selection (chosen and unchosen), Menger's paths (one path's resources vs another's). **Don't reach for flow when:** you have arbitrary subset constraints (NP-hard cover problems), arity > 2 constraints (often 3-SAT-like), or you need to pick an arbitrary subset of size $k$ (often combinatorial)."
      },
    ],
  },
  algorithms: {
    name: "Algorithms — How They Work",
    description: "The actual mechanics of major algorithms",
    cards: [
      {
        front: "BFS — what it does, how, and what it gives you",
        back: "Explores graph in waves outward from source. Maintains a queue. Visits all vertices at distance $k$ before any at distance $k+1$. Gives **shortest paths in unweighted graphs**. Runtime $O(m + n)$.",
        why: "**Why correct:** A vertex $v$ is added to the queue when first discovered, with distance equal to its discoverer's distance + 1. Since BFS processes vertices in queue (FIFO) order, all distance-$k$ vertices are processed before distance-$k+1$. **Use cases:** shortest paths in unweighted graphs, level-by-level traversal, finding connected components, bipartite testing (color levels alternately and check for monochromatic edges)."
      },
      {
        front: "DFS — what it does, how, and what it gives you",
        back: "Explores by going deep before wide. Maintains an implicit stack via recursion. Gives **topological order, SCCs, cycle detection, articulation points**. Runtime $O(m + n)$.",
        why: "**Why useful:** DFS naturally captures the **tree structure** of exploration — you can label edges as tree/back/forward/cross edges, which exposes deep structural properties. **Topological order:** post-order reverse of DFS gives valid topological order for DAGs. **SCCs:** Tarjan's or Kosaraju's algorithms use DFS twice. **Cycle detection:** in DFS, a back edge (pointing to an ancestor in the DFS tree) indicates a cycle."
      },
      {
        front: "Dijkstra's algorithm — full description",
        back: "Single-source shortest path on graphs with **non-negative** weights. Maintain priority queue keyed by tentative distance. Repeatedly extract min, relax outgoing edges. Runtime $O(m + n \\log n)$ with Fibonacci heap.",
        why: "**Why it works:** Greedy invariant — when you extract a vertex $u$ with minimum tentative distance, that distance is final. **Why?** Any path to $u$ must go through some vertex $v$ with smaller tentative distance, which would have been extracted first; with non-negative weights, going through unprocessed vertices can only make the path longer. **Why fails with negative weights:** the greedy invariant breaks — a longer path could be shortened by a negative edge later, but you've already 'committed' to $u$'s distance."
      },
      {
        front: "Bellman-Ford — full description",
        back: "Single-source shortest path with possibly **negative** weights (no negative cycles). Relax all $m$ edges $n - 1$ times. Runtime $O(mn)$. Detects negative cycles via an extra iteration.",
        why: "**Why $n - 1$ iterations:** A shortest path has at most $n - 1$ edges. After iteration $k$, all shortest paths using $\\leq k$ edges are correct (induction). **Why detects negative cycles:** if any distance still decreases on iteration $n$, there's a negative cycle reachable from source. **Use:** when Dijkstra fails (negative weights), or as a subroutine in Johnson's all-pairs shortest path algorithm."
      },
      {
        front: "Floyd-Warshall — full description",
        back: "All-pairs shortest paths on graphs with possibly negative weights (no negative cycles). DP over intermediate vertices. Runtime $O(n^3)$.",
        why: "**The recurrence:** $d_{ij}^{(k)} = \\min(d_{ij}^{(k-1)}, d_{ik}^{(k-1)} + d_{kj}^{(k-1)})$, where $d_{ij}^{(k)}$ is the shortest $i \\to j$ path using only $\\{1, \\ldots, k\\}$ as intermediates. **Why this works:** any shortest $i$-$j$ path either avoids $k$ (first case) or goes through $k$ exactly once (second case, splitting at $k$). $n$ rounds, each updating $n^2$ pairs in $O(1)$, gives $O(n^3)$. **In-place:** uses just one $n \\times n$ matrix."
      },
      {
        front: "Kruskal's MST algorithm",
        back: "Sort edges by weight. Process in order, adding edge if it doesn't create a cycle (use union-find to check). Runtime $O(m \\log n)$ dominated by sorting.",
        why: "**Why correct (cut property):** when we consider the lightest unprocessed edge $e$ that doesn't create a cycle, $e$ is the lightest edge crossing the cut between its component and the rest — so $e$ is in some MST. **Why union-find:** checking 'do $u, v$ have a path?' (would adding edge create a cycle?) reduces to 'are $u, v$ in same component?' which is union-find's job. With rank + path compression: $O(\\alpha(n))$ per op."
      },
      {
        front: "Prim's MST algorithm",
        back: "Start with arbitrary vertex. Repeatedly add the lightest edge connecting the current tree to a new vertex. Use a priority queue keyed by edge weights. Runtime $O(m + n \\log n)$ with Fibonacci heap.",
        why: "**Why correct (cut property):** the lightest edge crossing the cut between the current tree and the outside is in some MST, by the cut property. **Compare to Kruskal:** Prim grows one tree from a seed; Kruskal grows a forest that eventually merges. Prim is structurally similar to Dijkstra (both extract min-weight edge from a frontier). **When to prefer Prim:** dense graphs ($m \\approx n^2$) where avoiding a global sort matters."
      },
      {
        front: "Topological sort algorithm (Kahn's algorithm)",
        back: "Repeatedly extract a vertex with in-degree 0, output it, remove it from the graph (decrementing in-degrees of its successors). Output is a valid topological order. Runtime $O(m + n)$.",
        why: "**Why correct:** A vertex with in-degree 0 has no predecessors, so it can safely come first. After removing it, the remaining graph is still a DAG (removing a vertex can't create cycles), so we recurse. **DFS-based variant:** post-order traversal in reverse gives a topological order. **Why useful:** any DP on a DAG processes vertices in topological order so that subproblem dependencies are resolved first."
      },
      {
        front: "Strongly Connected Components — Tarjan's algorithm idea",
        back: "Single DFS that tracks 'low-link' values (lowest reachable vertex). When a vertex's low-link equals its own DFS index, pop the stack to form an SCC. Runtime $O(m + n)$.",
        why: "**Why low-link:** a vertex $v$ is the 'root' of its SCC in the DFS tree iff no back edge from $v$'s subtree reaches above $v$. low-link tracks the smallest DFS index reachable. When low-link($v$) = DFS-index($v$), $v$ is an SCC root. **Alternative — Kosaraju's:** simpler to remember. (1) DFS on $G$, push vertices to a stack in finish order. (2) Reverse all edges. (3) Pop stack, DFS in reverse graph from each unvisited vertex; each DFS yields one SCC."
      },
      {
        front: "Ford-Fulkerson max flow",
        back: "Repeatedly find an augmenting path in the residual graph; push as much flow as possible along it (= min residual capacity on path). Repeat until no augmenting path exists. Returns max flow.",
        why: "**Why correct (max-flow min-cut):** when no augmenting path exists, the set $S$ of vertices reachable from $s$ in the residual graph defines a cut. Every $S \\to T$ edge is saturated (else it'd be in residual). $|f| = c(S, T)$ exactly. So $f$ is max flow. **Runtime:** $O(m \\cdot \\lambda)$ for integer capacities. With real capacities or arbitrary path choice, can fail to terminate — use shortest augmenting paths instead."
      },
      {
        front: "Edmonds-Karp / shortest augmenting paths",
        back: "Same as Ford-Fulkerson, but always pick the shortest augmenting path (fewest edges) using BFS. Runtime $O(m^2 n)$ regardless of capacity values.",
        why: "**Why this fixes Ford-Fulkerson:** with arbitrary path choice, Ford-Fulkerson can take exponential iterations on adversarial inputs. Shortest paths impose monotonic structure: the shortest augmenting path length never decreases over iterations. Each edge can saturate $O(n)$ times before the path length increases past it. Total: $O(mn)$ saturations, each path $O(m)$ to find, gives $O(m^2 n)$."
      },
      {
        front: "2-SAT algorithm",
        back: "Build implication graph: each clause $(a \\vee b)$ becomes $\\neg a \\to b$ and $\\neg b \\to a$. Compute SCCs. Formula is satisfiable iff no variable $x$ is in the same SCC as $\\neg x$. Runtime $O(m + n)$.",
        why: "**Why correct:** if $x$ and $\\neg x$ are in the same SCC, there's a path $x \\to \\neg x$ AND $\\neg x \\to x$ in the implication graph — both ways, you derive a contradiction. So unsatisfiable. **Constructing assignment if satisfiable:** process SCCs in reverse topological order; for each unassigned variable $x$, set $x$ = true if its SCC is later than $\\neg x$'s SCC. **Why 2 vs 3 matters:** 2-clause $(a \\vee b)$ has only 2 implications; 3-clause $(a \\vee b \\vee c)$ has no clean implication structure (no single variable's value forces another)."
      },
      {
        front: "Longest path in a DAG",
        back: "Topologically sort. Process vertices in topological order, maintaining $\\text{dp}[v] = $ longest path ending at $v$. $\\text{dp}[v] = \\max_{(u, v) \\in E} \\text{dp}[u] + w(u, v)$. Runtime $O(m + n)$.",
        why: "**Why DAG longest path is easy but general longest path is NP-hard:** topological order ensures all predecessors of $v$ are processed before $v$, so the DP is well-defined and acyclic. In a general graph with cycles, you'd need to track the visited set in the state to avoid revisits, which blows up to exponential. **Use:** any DAG-structured problem with optimization over paths — scheduling, computing critical paths, parsing."
      },
      {
        front: "Union-Find with rank + path compression",
        back: "**makeSet($v$):** create a singleton. **find($v$):** follow parent pointers to root; on the way back, set every visited node's parent to the root (path compression). **union($u, v$):** find roots, attach the lower-rank root under the higher-rank root (union by rank). Amortized $O(\\alpha(n))$ per op.",
        why: "**Why each heuristic alone gives $O(\\log n)$:** union by rank keeps tree height $\\leq \\log n$ (since rank only increases when merging equal-rank trees). Path compression shortens paths over time. **Why both together give $O(\\alpha(n))$:** Tarjan's analysis (1975) shows the combined heuristics have a much tighter amortized bound. The proof uses a sophisticated potential function. **Practical takeaway:** treat union-find as $O(1)$ per op."
      },
      {
        front: "Quicksort with random pivot",
        back: "Pick a pivot uniformly at random. Partition array into $\\{< \\text{pivot}\\}$, $\\{= \\text{pivot}\\}$, $\\{> \\text{pivot}\\}$. Recurse on the two side parts. Expected runtime $O(n \\log n)$.",
        why: "**Why $O(n \\log n)$ expected:** consider any pair of elements at ranks $i < j$. They're compared iff one of them is the FIRST pivot picked from the range $[i, j]$. Probability $= 2/(j - i + 1)$. Total expected comparisons: $\\sum_{i<j} 2/(j-i+1) \\approx 2n H_n = \\Theta(n \\log n)$. **Why worst case $O(n^2)$:** with adversarial pivot choice (e.g., always smallest), partitions are unbalanced. Random pivot makes adversarial inputs impossible in expectation."
      },
      {
        front: "Dynamic programming — the four-section algorithm structure",
        back: "1. **Recursive spec:** define $\\text{SUB}(p_1, \\ldots, p_k)$ in English.\n2. **Final answer:** how to extract from subproblems.\n3. **Pseudocode:** base cases + recurrence.\n4. **Runtime:** # subproblems $\\times$ work per subproblem, with explicit DP/memoization mention.",
        why: "**Why this structure matters:** the rubric on your exams literally has line items for each of these four. Skipping any section costs 0.5–1 point. **Why DP works:** when subproblems overlap (same subproblem reached via different recursive paths), memoization avoids exponential blowup. The four-section structure forces you to identify the subproblem space (1), specify the connection to the original problem (2), give the algorithm (3), and bound total work (4)."
      },
      {
        front: "Bipartite matching via max flow — full algorithm",
        back: "Build network: $s \\to L$ (cap 1) $\\to R \\to t$ (cap 1). Original edges $L \\to R$ with cap 1. Compute max integer flow. Each unit of flow $s \\to \\ell \\to r \\to t$ gives matching edge $(\\ell, r)$. Runtime $O(mn)$ basic, $O(m\\sqrt{n})$ with Hopcroft-Karp.",
        why: "**Why integer flow gives matching:** with unit capacities, max integer flow exists (integrality theorem). Each $s$-$t$ path in the flow uses one $L$ vertex and one $R$ vertex (cap 1 prevents reuse). So the path edges $\\ell \\to r$ form a valid matching. **Why max flow = max matching:** any matching gives a flow of equal size; any integer flow gives a matching of equal size. **Hopcroft-Karp's speedup:** find multiple augmenting paths per phase, reducing to $\\sqrt{n}$ phases."
      },
      {
        front: "Push-relabel max flow — high level",
        back: "Maintain a 'preflow' (allows excess at vertices). Each vertex has a 'height'. **Push:** if vertex $v$ has excess and a neighbor $w$ with $h(w) = h(v) - 1$ has residual capacity, send flow. **Relabel:** if $v$ has excess but no admissible neighbor, raise $h(v)$. Runtime $O(n^3)$ FIFO.",
        why: "**Why preflow:** unlike Ford-Fulkerson which maintains a valid flow, push-relabel allows temporary excess and resolves it gradually. This enables more 'local' decisions. **Why heights work:** invariant $h(s) = n$, $h(t) = 0$, $h(u) \\leq h(v) + 1$ for residual edge $(u, v)$. Bounds height by $2n - 1$, total relabels $O(n^2)$. **Why faster than Edmonds-Karp:** $O(n^3)$ vs $O(m^2 n)$ — for dense graphs ($m \\approx n^2$), push-relabel wins."
      },
      {
        front: "Kruskal vs Prim — when to prefer each?",
        back: "**Kruskal:** simpler to implement, dominated by edge sort. Better for **sparse** graphs and when edges already sorted. $O(m \\log n)$.\n**Prim:** dominated by priority queue ops. Better for **dense** graphs. $O(m + n \\log n)$ with Fibonacci heap.",
        why: "**Same MST, different traversal:** Kruskal grows a forest globally (merging components); Prim grows one tree locally from a seed. Both correct via cut/cycle properties. **Edge cases:** Kruskal handles disconnected graphs naturally (output is min spanning forest); Prim needs to be restarted from each component. **Practical:** if graph is given as edge list, Kruskal is more natural; if given as adjacency list with priority access, Prim is."
      },
      {
        front: "Misra-Gries heavy hitters — full algorithm",
        back: "Maintain $k - 1$ counters. For each item $x$ in stream:\n• if $x$ has counter, increment\n• else if some counter is 0, start it for $x$\n• else decrement all counters\n\nAfter pass, any item appearing $> n/k$ times is among the tracked. Verify with second pass. $O(k)$ space, $O(n)$ time.",
        why: "**Why decrement-all is the magic:** when we decrement, we 'cancel' one occurrence of $x$ against $k - 1$ other items (one each from the other counters). For each cancellation, $k$ items lose one count. So an item $y$ with frequency $> n/k$ can be cancelled at most $\\lfloor n/k \\rfloor$ times — its counter ends positive. **Why $k - 1$ counters not $k$:** this is what the tight analysis allows. With $k$ counters, we'd need $> n/(k+1)$ frequency."
      },
      {
        front: "Set cover via randomized rounding",
        back: "Solve LP relaxation: $\\min \\sum_S x_S$ s.t. $\\sum_{S \\ni e} x_S \\geq 1$, $x_S \\in [0, 1]$. Round: include $S$ with probability $\\min(1, c \\log n \\cdot x_S)$. Repeat / verify. $O(\\log n)$-approximation.",
        why: "**Why LP gives a lower bound:** the integer optimum is a feasible LP solution (set $x_S \\in \\{0, 1\\}$), so LP optimum $\\leq$ integer optimum. **Why rounding gives $O(\\log n)$:** expected solution size = $c \\log n \\cdot $ LP $\\leq c \\log n \\cdot $ OPT. Probability of element $e$ being uncovered: $\\prod_{S \\ni e}(1 - c \\log n \\cdot x_S) \\leq e^{-c \\log n} = n^{-c}$. Union bound over $n$ elements: all covered with prob $\\geq 1 - n^{-c+1}$. Take $c$ large enough."
      },
      {
        front: "MAX-3SAT random assignment",
        back: "Assign each variable to true/false uniformly at random. Each 3-clause satisfied with probability $1 - 1/8 = 7/8$. Expected fraction satisfied: $7/8$. So $7/8$-approximation in expectation.",
        why: "**Why $7/8$:** clause $(\\ell_1 \\vee \\ell_2 \\vee \\ell_3)$ false iff all three literals false. Each literal is false with prob $1/2$, independent. $P(\\text{clause false}) = 1/8$. Linearity: $E[\\text{satisfied}] = 7m/8$. **Tightness:** Håstad showed $7/8 + \\epsilon$ approximation is NP-hard for any $\\epsilon > 0$, so this trivial algorithm is optimal! **Lesson:** sometimes the random algorithm is the best polynomial algorithm."
      },
      {
        front: "Interval scheduling — earliest deadline first",
        back: "Sort jobs by **finish time**. Process in order; greedily pick a job if compatible with previously picked jobs. Optimal for max number of compatible jobs. $O(n \\log n)$.",
        why: "**Why earliest finish first works (exchange argument):** suppose optimal $\\text{OPT}$ picks job $j$ first, but our greedy picks $g$ (with earlier finish). Swap: replace $j$ with $g$ in OPT. Still valid (since $g$ finishes earlier, doesn't conflict with later choices). Same size. Repeat. Converges to greedy without losing size. **Why earliest start fails:** an early-starting job might be very long, blocking many shorter jobs. **Why shortest first fails:** a short job might block two longer non-overlapping jobs."
      },
      {
        front: "Why DAG-ness makes longest path easy but general graphs hard",
        back: "**DAG:** topological order ensures every vertex's longest-path subproblem depends only on earlier-processed vertices. Simple DP: $O(m + n)$. **General graph:** cycles allow revisits, so 'longest simple path' requires the visited set in the state — exponential. NP-hard.",
        why: "**The state explosion:** in a DAG, the optimal longest path ending at $v$ is uniquely determined by $v$ and the predecessors' values. In a cyclic graph, paths to $v$ can take infinitely many shapes (revisiting various subsets), and 'longest **simple** path' (no revisits) requires tracking which vertices are already on the path — $2^n$ states. **Lesson:** acyclicity is the key feature that makes path optimization tractable. When you see 'longest path', first ask: is the graph a DAG?"
      },
      {
        front: "Layered graph trick (e.g., for budget constraints)",
        back: "When a problem has a small finite resource (budget $k$, parity, step count, $\\leq j$ special operations), build $G' = G \\times \\{0, 1, \\ldots, k\\}$. Vertices $(v, j)$ = 'at $v$ having used resource $j$'. Edges within layers as usual; edges across layers consume resource. Run shortest path / BFS on $G'$.",
        why: "**Why this works:** the layered graph encodes the resource consumption explicitly in the vertex set. Now standard shortest path / BFS algorithms work without modification. **Size blow-up:** $O(nk)$ vertices, $O(mk)$ edges. **Use cases:** Tolls (M1 Q23), shortest path with up to $j$ edge flips (M2 Q15), parity-constrained walks ($s_{\\text{even}}, s_{\\text{odd}}$ duplicates), at most $k$ tolls / hops / etc."
      },
      {
        front: "Why min cut is in P but max cut is NP-hard",
        back: "**Min $(s, t)$-cut:** find min-capacity edge set separating $s$ from $t$. By max-flow min-cut, equals max flow. Polynomial.\n**Max cut:** find partition $(S, V \\setminus S)$ maximizing edges crossing. NP-hard.\n\nDifferent problems despite similar names!",
        why: "**Why min cut is easy:** LP duality. The min cut LP has an integral optimum (cut characteristic vector), and LP duality with max flow gives polynomial. **Why max cut is hard:** no such clean polyhedral structure. Max cut decision (cut size $\\geq k$) reduces from NAE-3SAT. **Approximation:** random partition gives $1/2$-approximation for max cut; Goemans-Williamson SDP gives $0.878$. **Lesson:** when you see 'cut' in a problem statement, immediately ask: is there a designated source/sink? If yes, probably P. If you're partitioning the whole graph, probably hard."
      },
    ],
  },
};

// ============================================================================
// PROBLEM TEMPLATES — pre-curated problems for reliable practice
// ============================================================================

const PROBLEM_TEMPLATES = {
  sums: {
    name: "Asymptotic Sums",
    seedProblems: [
      { q: "$S(n) = \\sum_{i=1}^{n} (3i + 7)$. Find $(a, b)$ for smallest values such that $S(n) = O(n^a \\log^b n)$.", answer: "$(a, b) = (2, 0)$", explanation: "Split: $\\sum 3i = 3 \\cdot \\Theta(n^2) = \\Theta(n^2)$, and $\\sum 7 = 7n = \\Theta(n)$. Max is $\\Theta(n^2)$, so $(a, b) = (2, 0)$." },
      { q: "$S(n) = \\sum_{i=1}^{n} \\frac{5}{i^{2.3}}$", answer: "$(a, b) = (0, 0)$", explanation: "Exponent $2.3 > 1$, so the sum converges to a constant. $\\Theta(1)$." },
      { q: "$S(n) = \\sum_{i=1}^{n} \\frac{2}{i}$", answer: "$(a, b) = (0, 1)$", explanation: "Constant times harmonic sum: $2 H_n = \\Theta(\\ln n)$. $(a, b) = (0, 1)$." },
      { q: "$S(n) = \\sum_{i=1}^{n} \\left(\\frac{4}{5}\\right)^i$", answer: "$(a, b) = (0, 0)$", explanation: "Geometric with ratio $4/5 < 1$, converges to a constant. $\\Theta(1)$." },
      { q: "$S(n) = \\sum_{i=1}^{\\log n} 3^i$", answer: "$(a, b) = (\\log_2 3, 0) \\approx (1.58, 0)$", explanation: "Geometric with ratio $> 1$, dominated by last term: $3^{\\log_2 n} = n^{\\log_2 3} \\approx n^{1.58}$." },
      { q: "$S(n) = \\sum_{i=1}^{n} \\left(i^2 + \\frac{1}{\\sqrt{i}}\\right)$", answer: "$(a, b) = (3, 0)$", explanation: "Split: $\\sum i^2 = \\Theta(n^3)$, $\\sum 1/\\sqrt{i} = \\Theta(\\sqrt{n})$. Max is $\\Theta(n^3)$." },
      { q: "$S(n) = \\sum_{i=1}^{n} \\log i$", answer: "$(a, b) = (1, 1)$", explanation: "$\\sum \\log i = \\log(n!) \\approx n \\log n$ by Stirling. $\\Theta(n \\log n)$." },
    ],
  },
  recurrences: {
    name: "Recurrence Trees",
    seedProblems: [
      { q: "$T(n) = 2T(n/4) + n$, $T(1) = 1$. Find $(a, b)$.", answer: "$(a, b) = (1, 0)$", explanation: "$s = 2/4 = 1/2 < 1$. Root-heavy. $T = \\Theta(n)$." },
      { q: "$T(n) = 4T(n/2) + n$, $T(1) = 1$.", answer: "$(a, b) = (2, 0)$", explanation: "$s = 4/2 = 2 > 1$. Leaves-heavy. $d = \\log_2 4 = 2$. $T = \\Theta(n^2)$." },
      { q: "$T(n) = 2T(n/2) + n^2$, $T(1) = 1$.", answer: "$(a, b) = (2, 0)$", explanation: "Per-level work decreases: at level $k$, work $= 2^k \\cdot (n/2^k)^2 = n^2/2^k$. Geometric, sum $= \\Theta(n^2)$. Root dominates because $f(n) = n^2$ is super-linear." },
      { q: "$T(n) = T(n/2) + T(n/4) + T(n/8) + n$, $T(1) = 1$.", answer: "$(a, b) = (1, 0)$", explanation: "$s = 1/2 + 1/4 + 1/8 = 7/8 < 1$. Root-heavy. $T = \\Theta(n)$." },
      { q: "$T(n) = 3T(n/2) + n$, $T(1) = 1$.", answer: "$(a, b) = (\\log_2 3, 0) \\approx (1.58, 0)$", explanation: "$s = 3/2 > 1$. Leaves-heavy. $d = \\log_2 3 \\approx 1.58$. $T = \\Theta(n^{\\log_2 3})$." },
      { q: "$T(n) = 8T(n/2) + n^3$, $T(1) = 1$.", answer: "$(a, b) = (3, 1)$", explanation: "Per-level work is constant: $8^k \\cdot (n/2^k)^3 = n^3$. All $\\log n$ levels do $n^3$ work. $\\Theta(n^3 \\log n)$." },
    ],
  },
  classification: {
    name: "$(k, \\ell)$ Classification",
    seedProblems: [
      { q: "Given a directed graph $G$ with $m$ edges, $n$ vertices, and $s, t \\in V$, find the minimum number of edges in any path from $s$ to $t$.", answer: "$(k, \\ell) = (1, 0)$", explanation: "BFS from $s$, return distance to $t$. $O(m + n)$." },
      { q: "Given undirected $G$ and integer $k$ as input, decide if $G$ has an independent set of size at least $k$.", answer: "$(k, \\ell) = (-1, -1)$", explanation: "NP-hard (general independent set decision)." },
      { q: "Given directed $G$ with positive real edge weights, find shortest path from $s$ to $t$.", answer: "$(k, \\ell) = (1, 0)$", explanation: "Dijkstra. $O(m + n \\log n)$. Treating $\\log n$ as polylog, $(1, 0)$." },
      { q: "Given DAG with real edge weights, find longest path from $s$ to $t$.", answer: "$(k, \\ell) = (1, 0)$", explanation: "DP on topological order. $O(m + n)$." },
      { q: "Given undirected $G$ with positive integer weights and a subset $T \\subseteq V$ of marked vertices, find min weight subgraph connecting all vertices in $T$ (Steiner tree).", answer: "$(k, \\ell) = (-1, -1)$", explanation: "Steiner tree is NP-hard. NOT MST because only marked vertices need connecting." },
      { q: "Given directed $G$, decide if there's a vertex reachable from every other vertex.", answer: "$(k, \\ell) = (1, 0)$", explanation: "Compute SCCs, check condensation has a unique sink. $O(m + n)$." },
      { q: "Given undirected $G$ and integer $k$ as input, find a vertex cover of size at most $k$.", answer: "$(k, \\ell) = (-1, -1)$", explanation: "Vertex cover decision problem is NP-hard." },
      { q: "Given undirected weighted $G$, find min weight spanning subgraph where every vertex has degree exactly 2.", answer: "$(k, \\ell) = (-1, -1)$", explanation: "Each vertex degree 2 = a disjoint union of cycles spanning all vertices. Reduces from Hamiltonian cycle." },
    ],
  },
  truefalse: {
    name: "Graph Theory T/F",
    seedProblems: [
      { q: "T/F: In any undirected graph $G$, the minimum $(s, t)$-cut equals the maximum number of edge-disjoint $s$-$t$ paths.", answer: "True", explanation: "Menger's theorem (edge version). Max-flow min-cut applied to unit capacities." },
      { q: "T/F: Every spanning tree of $G$ has the same number of edges.", answer: "True", explanation: "All spanning trees of a connected graph on $n$ vertices have exactly $n - 1$ edges." },
      { q: "T/F: If $G$ is connected and has $n$ vertices and $n - 1$ edges, then $G$ is a tree.", answer: "True", explanation: "Connected with $n - 1$ edges has no cycles, so it's a tree." },
      { q: "T/F: In a bipartite graph, max matching $=$ max independent set.", answer: "False", explanation: "By König: max matching $=$ min VC. Max IS $= n - $ min VC. So max IS $= n - $ max matching, not equal." },
      { q: "T/F: Adding a single edge to a tree creates exactly one cycle.", answer: "True", explanation: "The new edge plus the unique tree path between its endpoints forms exactly one cycle." },
      { q: "T/F: A directed graph $G$ is strongly connected iff for every pair $(s, t)$, min $(s, t)$-cut $\\geq 1$.", answer: "True", explanation: "Min cut $\\geq 1$ for every pair means at least one path exists in both directions = strong connectivity." },
      { q: "T/F: In an unweighted graph, BFS produces a shortest-path tree from the source.", answer: "True", explanation: "BFS computes shortest paths in unweighted graphs by definition." },
      { q: "T/F: Dijkstra's algorithm is correct on graphs with negative edge weights as long as there are no negative cycles.", answer: "False", explanation: "Dijkstra requires non-negative weights. The greedy choice can be wrong with negative edges. Use Bellman-Ford." },
    ],
  },
  amortized: {
    name: "Amortized Analysis",
    seedProblems: [
      { q: "A data structure has $n$ operations. The $k$-th operation costs $k$ if $k$ is a power of 2, and 1 otherwise. What is the amortized cost per operation?", answer: "$O(1)$", explanation: "Total cost: $\\sum_{i=0}^{\\log n} 2^i + (n - \\log n) = O(n)$. Amortized: $O(n)/n = O(1)$." },
      { q: "Inserting into a dynamic array that doubles when full. Amortized cost per insert?", answer: "$O(1)$", explanation: "Charge 3 per insert: 1 actual + 2 banked for future moves. $n$ inserts cost $O(n)$ total." },
      { q: "Stack with push, pop, and MULTIPOP$(k)$ that pops $\\min(k, \\text{size})$ elements. Amortized cost per operation?", answer: "$O(1)$", explanation: "Each element pushed once, popped at most once. Total work over $n$ operations $\\leq 2n$. Amortized $O(1)$." },
      { q: "Binary counter where increment cost equals the number of bits flipped. Amortized cost per increment?", answer: "$O(1)$", explanation: "Bit $i$ flipped $n/2^i$ times in $n$ increments. Total: $n \\cdot \\sum 1/2^i = O(n)$." },
    ],
  },
  randomization: {
    name: "Randomization",
    seedProblems: [
      { q: "Flip a fair coin $n$ times. What is the expected number of times we see HH (consecutive heads at positions $i, i+1$)?", answer: "$(n-1)/4$", explanation: "Indicator $X_i = 1$ if positions $i, i+1$ are both heads. $P(X_i = 1) = 1/4$. There are $n - 1$ such pairs. By linearity: $E = (n-1)/4$." },
      { q: "Random permutation of $\\{1, \\ldots, n\\}$. Expected number of fixed points?", answer: "$1$", explanation: "Indicator $X_i = 1$ if $i$ is at position $i$. $P(X_i = 1) = 1/n$. By linearity: $E = n \\cdot 1/n = 1$." },
      { q: "Random tournament on $n$ vertices (edge between every pair, oriented uniformly at random). Expected number of vertices with out-degree exactly $k$?", answer: "$n \\cdot \\binom{n-1}{k} / 2^{n-1}$", explanation: "Each vertex's out-degree $\\sim \\text{Binomial}(n-1, 1/2)$. $P(\\text{out-deg} = k) = \\binom{n-1}{k}/2^{n-1}$. By linearity: $E = n \\cdot \\binom{n-1}{k}/2^{n-1}$." },
      { q: "Throw $n$ balls into $n$ bins uniformly at random. Expected number of empty bins?", answer: "$n(1 - 1/n)^n \\approx n/e$", explanation: "Indicator: $X_i = 1$ if bin $i$ is empty. $P(X_i = 1) = (1 - 1/n)^n \\approx 1/e$. Linearity: $E \\approx n/e$." },
      { q: "Expected number of comparisons in randomized quicksort on $n$ distinct elements?", answer: "$\\Theta(n \\log n)$, specifically $2n \\ln n + O(n)$", explanation: "Pair $(i, j)$ compared with probability $2/(j - i + 1)$. Sum: $\\sum_{i<j} 2/(j-i+1) = 2n H_n \\approx 2n \\ln n$." },
    ],
  },
};

// ============================================================================
// MAIN APP
// ============================================================================

export default function StudyApp() {
  const [view, setView] = useState("home");
  const [scores, setScores] = useState({});
  const [storageReady, setStorageReady] = useState(false);

  // Load scores on mount from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("study_scores");
      if (raw) {
        setScores(JSON.parse(raw));
      }
    } catch (e) {
      // No prior scores, that's fine
    }
    setStorageReady(true);
  }, []);

  // Save scores when they change
  const updateScore = (key, attempts, correct) => {
    const newScores = {
      ...scores,
      [key]: {
        attempts: (scores[key]?.attempts || 0) + attempts,
        correct: (scores[key]?.correct || 0) + correct,
      },
    };
    setScores(newScores);
    try {
      localStorage.setItem("study_scores", JSON.stringify(newScores));
    } catch (e) {
      console.error("Failed to save scores:", e);
    }
  };

  // Load MathJax once with proper config
  useEffect(() => {
    if (window.MathJax) return;
    // Configure BEFORE loading
    window.MathJax = {
      tex: {
        inlineMath: [["$", "$"], ["\\(", "\\)"]],
        displayMath: [["$$", "$$"], ["\\[", "\\]"]],
        processEscapes: true,
      },
      options: {
        skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"],
      },
      startup: {
        typeset: false,
      },
    };
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-mml-chtml.js";
    script.async = true;
    document.head.appendChild(script);
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900" style={{ fontFamily: "'IBM Plex Sans', -apple-system, sans-serif" }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Fraunces:wght@600;700;900&display=swap" />

      <header className="border-b-2 border-stone-900 bg-stone-50 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => setView("home")} className="text-2xl font-black tracking-tight" style={{ fontFamily: "'Fraunces', serif" }}>
            CS381 <span className="text-amber-700">·</span> exam prep
          </button>
          <div className="flex gap-1 text-sm">
            <NavBtn active={view === "home"} onClick={() => setView("home")}>home</NavBtn>
            <NavBtn active={view === "flashcards"} onClick={() => setView("flashcards")}>flashcards</NavBtn>
            <NavBtn active={view === "practice"} onClick={() => setView("practice")}>practice</NavBtn>
            <NavBtn active={view === "wordproblems"} onClick={() => setView("wordproblems")}>word problems</NavBtn>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {view === "home" && <HomeView scores={scores} setView={setView} />}
        {view === "flashcards" && <FlashcardsView />}
        {view === "practice" && <PracticeView scores={scores} updateScore={updateScore} />}
        {view === "wordproblems" && <WordProblemsView scores={scores} updateScore={updateScore} />}
      </main>

      <footer className="border-t border-stone-300 mt-20 py-6 text-center text-xs text-stone-500">
        4 days. you've got this.
      </footer>
    </div>
  );
}

function NavBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 font-medium transition-colors ${
        active ? "bg-stone-900 text-stone-50" : "hover:bg-stone-200"
      }`}
    >
      {children}
    </button>
  );
}

// ============================================================================
// HOME VIEW
// ============================================================================

function HomeView({ scores, setView }) {
  const totalAttempts = Object.values(scores).reduce((sum, s) => sum + (s.attempts || 0), 0);
  const totalCorrect = Object.values(scores).reduce((sum, s) => sum + (s.correct || 0), 0);
  const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <div className="space-y-12">
      <section className="border-2 border-stone-900 p-8 bg-amber-50">
        <h1 className="text-5xl font-black mb-4" style={{ fontFamily: "'Fraunces', serif" }}>
          Final exam prep <span className="text-amber-700">·</span> 4 days
        </h1>
        <p className="text-lg text-stone-700 max-w-2xl leading-relaxed">
          Three modes: <strong>flashcards</strong> for memorization (sums, recurrences, classification, reductions, runtimes),{" "}
          <strong>practice</strong> for short-answer drilling with hints, and <strong>word problems</strong> with AI grading and 5-hint progressive help.
        </p>
        <div className="mt-6 flex gap-3">
          <button onClick={() => setView("flashcards")} className="px-6 py-3 bg-stone-900 text-stone-50 font-semibold hover:bg-stone-700">
            start with flashcards →
          </button>
          <button onClick={() => setView("practice")} className="px-6 py-3 border-2 border-stone-900 font-semibold hover:bg-stone-900 hover:text-stone-50">
            jump to practice
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Fraunces', serif" }}>session stats</h2>
        <div className="grid grid-cols-3 gap-4">
          <Stat label="attempts" value={totalAttempts} />
          <Stat label="correct" value={totalCorrect} />
          <Stat label="accuracy" value={`${accuracy}%`} />
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Fraunces', serif" }}>by topic</h2>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(FLASHCARD_DECKS).map(([key, deck]) => {
            const s = scores[key];
            const acc = s && s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : null;
            return (
              <div key={key} className="border border-stone-300 p-4 flex justify-between items-center bg-white hover:border-stone-900 transition-colors">
                <div>
                  <div className="font-semibold">{deck.name}</div>
                  <div className="text-xs text-stone-500">{deck.description}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                    {acc !== null ? `${acc}%` : "—"}
                  </div>
                  <div className="text-xs text-stone-500">{s?.attempts || 0} attempts</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="border-2 border-stone-900 p-6 bg-white">
      <div className="text-xs uppercase tracking-widest text-stone-500 mb-2">{label}</div>
      <div className="text-4xl font-bold" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{value}</div>
    </div>
  );
}

// ============================================================================
// FLASHCARDS VIEW
// ============================================================================

function FlashcardsView() {
  const [selectedDeck, setSelectedDeck] = useState(null);
  const [cardIndex, setCardIndex] = useState(0);
  // 0 = question, 1 = answer, 2 = answer + why
  const [revealLevel, setRevealLevel] = useState(0);

  if (!selectedDeck) {
    return (
      <div>
        <h1 className="text-4xl font-black mb-2" style={{ fontFamily: "'Fraunces', serif" }}>flashcard decks</h1>
        <p className="text-stone-600 mb-8">click a card to reveal answer; click again to reveal the &quot;why&quot;. all math rendered with MathJax.</p>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(FLASHCARD_DECKS).map(([key, deck]) => (
            <button
              key={key}
              onClick={() => { setSelectedDeck(key); setCardIndex(0); setRevealLevel(0); }}
              className="border-2 border-stone-900 p-5 text-left bg-white hover:bg-amber-50 transition-colors"
            >
              <div className="font-bold text-lg mb-1">{deck.name}</div>
              <RichText text={deck.description} className="text-sm text-stone-600 mb-2" />
              <div className="text-xs text-stone-500">{deck.cards.length} cards</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const deck = FLASHCARD_DECKS[selectedDeck];
  const card = deck.cards[cardIndex];

  const advance = () => {
    if (revealLevel < 2 && card.why) setRevealLevel(revealLevel + 1);
    else if (revealLevel === 0) setRevealLevel(1);
  };

  const goToCard = (newIndex) => {
    setCardIndex(newIndex);
    setRevealLevel(0);
  };

  return (
    <div>
      <button onClick={() => setSelectedDeck(null)} className="text-sm text-stone-600 hover:text-stone-900 mb-6">
        ← back to decks
      </button>

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-black" style={{ fontFamily: "'Fraunces', serif" }}>{deck.name}</h1>
        <div className="text-sm text-stone-500" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {cardIndex + 1} / {deck.cards.length}
        </div>
      </div>

      <div className="border-2 border-stone-900 bg-white min-h-[300px] mb-6 overflow-hidden">
        {/* Question section — always visible */}
        <div
          onClick={advance}
          className={`p-8 cursor-pointer transition-colors ${revealLevel === 0 ? "bg-white hover:bg-amber-50 min-h-[280px] flex items-center justify-center" : "bg-stone-50 border-b border-stone-300"}`}
        >
          <div className="w-full max-w-3xl mx-auto">
            <div className="text-xs uppercase tracking-widest text-stone-500 mb-3">question</div>
            <RichText
              key={`q-${selectedDeck}-${cardIndex}`}
              text={card.front}
              className="leading-relaxed"
              style={{ fontSize: revealLevel === 0 ? "1.35rem" : "1.1rem" }}
            />
            {revealLevel === 0 && (
              <div className="text-xs text-stone-400 mt-6 text-center">click to reveal answer</div>
            )}
          </div>
        </div>

        {/* Answer section */}
        {revealLevel >= 1 && (
          <div
            onClick={card.why && revealLevel === 1 ? advance : undefined}
            className={`p-8 ${card.why && revealLevel === 1 ? "cursor-pointer hover:bg-amber-50" : ""} ${revealLevel === 2 ? "border-b border-stone-300" : ""}`}
          >
            <div className="w-full max-w-3xl mx-auto">
              <div className="text-xs uppercase tracking-widest text-amber-700 mb-3">answer</div>
              <RichText
                key={`a-${selectedDeck}-${cardIndex}`}
                text={card.back}
                className="leading-relaxed text-lg"
              />
              {card.why && revealLevel === 1 && (
                <div className="text-xs text-stone-400 mt-6">click to see <em>why</em> →</div>
              )}
            </div>
          </div>
        )}

        {/* Why section */}
        {revealLevel >= 2 && card.why && (
          <div className="p-8 bg-amber-50/50">
            <div className="w-full max-w-3xl mx-auto">
              <div className="text-xs uppercase tracking-widest text-stone-700 mb-3">why this is true</div>
              <RichText
                key={`w-${selectedDeck}-${cardIndex}`}
                text={card.why}
                className="leading-relaxed text-stone-800"
                style={{ lineHeight: "1.7" }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between gap-3">
        <button
          onClick={() => goToCard((cardIndex - 1 + deck.cards.length) % deck.cards.length)}
          className="px-6 py-3 border-2 border-stone-900 hover:bg-stone-900 hover:text-stone-50 font-semibold"
        >
          ← prev
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => goToCard(0)}
            className="px-6 py-3 text-stone-600 hover:text-stone-900"
          >
            restart
          </button>
          <button
            onClick={() => setRevealLevel(card.why ? 2 : 1)}
            disabled={revealLevel >= (card.why ? 2 : 1)}
            className="px-6 py-3 text-amber-700 hover:text-amber-900 disabled:opacity-30 font-semibold"
          >
            reveal all
          </button>
        </div>
        <button
          onClick={() => goToCard((cardIndex + 1) % deck.cards.length)}
          className="px-6 py-3 bg-stone-900 text-stone-50 hover:bg-stone-700 font-semibold"
        >
          next →
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// PRACTICE VIEW (short-answer with AI generation + AI grading)
// ============================================================================

// ============================================================================
// API helper — wraps the /api/claude proxy with clear error reporting.
// Throws an Error with a useful message that the caller can show to the user.
// ============================================================================

async function callClaude({ prompt, maxTokens = 1000 }) {
  let response;
  try {
    response = await fetch("/api/claude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      }),
    });
  } catch (e) {
    throw new Error("Could not reach the API. Are you running with `vercel dev` instead of `pnpm dev`?");
  }

  let data;
  try {
    data = await response.json();
  } catch (e) {
    throw new Error("API returned a non-JSON response. Check Vercel logs.");
  }

  if (!response.ok) {
    const msg = data?.error || `API error ${response.status}`;
    throw new Error(msg);
  }

  if (!data.content || !Array.isArray(data.content)) {
    throw new Error("API returned an unexpected response shape.");
  }

  return data.content
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("\n");
}

function PracticeView({ scores, updateScore }) {
  const [topic, setTopic] = useState(null);
  const [problem, setProblem] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hints, setHints] = useState([]);
  const [hintLoading, setHintLoading] = useState(false);
  const [seenSeeds, setSeenSeeds] = useState(new Set());

  const startTopic = (t) => {
    setTopic(t);
    setSeenSeeds(new Set());
    generateProblem(t, new Set());
  };

  const generateProblem = async (t, seen) => {
    setLoading(true);
    setFeedback(null);
    setUserAnswer("");
    setHintsUsed(0);
    setHints([]);

    const template = PROBLEM_TEMPLATES[t];

    // Use seed problems first, then AI-generated
    const unusedSeeds = template.seedProblems.filter((_, i) => !seen.has(i));
    if (unusedSeeds.length > 0) {
      const idx = template.seedProblems.indexOf(unusedSeeds[0]);
      const newSeen = new Set(seen);
      newSeen.add(idx);
      setSeenSeeds(newSeen);
      setProblem(unusedSeeds[0]);
      setLoading(false);
      return;
    }

    // Generate via AI
    try {
      const prompt = buildGenerationPrompt(t);
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
      const cleaned = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setProblem({ q: parsed.question, answer: parsed.answer, explanation: parsed.explanation });
    } catch (e) {
      console.error("Generation failed:", e);
      // Fallback: cycle through seeds
      const fallbackIdx = Math.floor(Math.random() * template.seedProblems.length);
      setProblem(template.seedProblems[fallbackIdx]);
    }
    setLoading(false);
  };

  const submitAnswer = async () => {
    if (!userAnswer.trim()) return;
    setLoading(true);

    try {
      const prompt = `You are grading a short answer for a CS algorithms course.

Question: ${problem.q}
Student answer: ${userAnswer}
Correct answer: ${problem.answer}
Explanation: ${problem.explanation}

Determine if the student's answer is correct. Be lenient on formatting (e.g., "(1, 0)" and "k=1, l=0" are the same). Be strict on numerical correctness.

Respond ONLY in JSON:
{
  "correct": true or false,
  "feedback": "1-2 sentence feedback explaining why and what to remember"
}`;
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 500,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
      const cleaned = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setFeedback(parsed);
      updateScore(topic, 1, parsed.correct ? 1 : 0);
    } catch (e) {
      console.error("Grading failed:", e);
      // Simple fallback grading
      const isMatch = userAnswer.toLowerCase().replace(/\s/g, "").includes(problem.answer.toLowerCase().replace(/\s/g, "").slice(0, 5));
      setFeedback({
        correct: isMatch,
        feedback: isMatch ? "Looks right!" : `Expected: ${problem.answer}. ${problem.explanation}`,
      });
      updateScore(topic, 1, isMatch ? 1 : 0);
    }
    setLoading(false);
  };

  const requestHint = async () => {
    if (hintsUsed >= 5) return;
    setHintLoading(true);

    try {
      const hintLevel = hintsUsed + 1;
      const prompt = `You are tutoring a CS student on this problem:

Question: ${problem.q}
Correct answer: ${problem.answer}
Full explanation: ${problem.explanation}

The student has already received ${hintsUsed} hints (each progressively more revealing). Give hint #${hintLevel} of 5.

Hint level guide:
- Level 1: General approach or what category of problem this is
- Level 2: Identify the key technique or formula to use
- Level 3: Set up the problem (e.g., compute the relevant quantity)
- Level 4: Most of the way to the answer, just don't give the final value
- Level 5: Essentially the answer with explanation

Respond ONLY with the hint text (no JSON, no preamble). 1-3 sentences.`;
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 300,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
      setHints([...hints, text]);
      setHintsUsed(hintsUsed + 1);
    } catch (e) {
      setHints([...hints, "Hint unavailable. Try working through the explanation in the flashcards."]);
      setHintsUsed(hintsUsed + 1);
    }
    setHintLoading(false);
  };

  if (!topic) {
    return (
      <div>
        <h1 className="text-4xl font-black mb-2" style={{ fontFamily: "'Fraunces', serif" }}>practice problems</h1>
        <p className="text-stone-600 mb-8">short-answer drills with hints + AI grading. answers tracked per topic.</p>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(PROBLEM_TEMPLATES).map(([key, template]) => {
            const s = scores[key];
            const acc = s && s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : null;
            return (
              <button
                key={key}
                onClick={() => startTopic(key)}
                className="border-2 border-stone-900 p-5 text-left bg-white hover:bg-amber-50 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="font-bold text-lg">{template.name}</div>
                  {acc !== null && (
                    <div className="text-sm font-mono">{acc}% ({s.attempts})</div>
                  )}
                </div>
                <div className="text-xs text-stone-500 mt-2">{template.seedProblems.length} curated + AI-generated</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => { setTopic(null); setProblem(null); setFeedback(null); }} className="text-sm text-stone-600 hover:text-stone-900 mb-6">
        ← back to topics
      </button>

      <h1 className="text-3xl font-black mb-6" style={{ fontFamily: "'Fraunces', serif" }}>{PROBLEM_TEMPLATES[topic].name}</h1>

      {loading && !problem ? (
        <div className="text-stone-500 italic">generating problem...</div>
      ) : problem ? (
        <div className="space-y-6">
          <div className="border-2 border-stone-900 bg-white p-6">
            <div className="text-xs uppercase tracking-widest text-stone-500 mb-3">problem</div>
            <RichText text={problem.q} className="text-lg leading-relaxed" />
          </div>

          {!feedback && (
            <div className="space-y-3">
              <textarea
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="your answer (e.g., (1, 0), or NP-hard, or True)"
                className="w-full border-2 border-stone-300 focus:border-stone-900 outline-none p-4 font-mono"
                rows={3}
              />
              <div className="flex gap-3 items-center">
                <button
                  onClick={submitAnswer}
                  disabled={loading || !userAnswer.trim()}
                  className="px-6 py-3 bg-stone-900 text-stone-50 font-semibold hover:bg-stone-700 disabled:opacity-40"
                >
                  {loading ? "grading..." : "submit"}
                </button>
                <button
                  onClick={requestHint}
                  disabled={hintsUsed >= 5 || hintLoading}
                  className="px-6 py-3 border-2 border-amber-700 text-amber-700 font-semibold hover:bg-amber-700 hover:text-stone-50 disabled:opacity-40"
                >
                  {hintLoading ? "..." : `hint (${hintsUsed}/5)`}
                </button>
              </div>
            </div>
          )}

          {hints.length > 0 && (
            <div className="space-y-2">
              {hints.map((h, i) => (
                <div key={i} className="border-l-4 border-amber-700 bg-amber-50 p-4">
                  <div className="text-xs uppercase tracking-widest text-amber-700 mb-2">hint {i + 1}/5</div>
                  <RichText text={h} />
                </div>
              ))}
            </div>
          )}

          {feedback && (
            <div className={`border-2 p-6 ${feedback.correct ? "border-green-700 bg-green-50" : "border-red-700 bg-red-50"}`}>
              <div className={`text-xs uppercase tracking-widest mb-2 ${feedback.correct ? "text-green-700" : "text-red-700"}`}>
                {feedback.correct ? "correct" : "not quite"}
              </div>
              <RichText text={feedback.feedback} className="mb-3" />
              <div className="text-sm border-t border-stone-300 pt-3 mt-3">
                <div className="font-semibold mb-1">expected answer:</div>
                <RichText text={problem.answer} className="font-mono" />
                <div className="font-semibold mt-3 mb-1">explanation:</div>
                <RichText text={problem.explanation} />
              </div>
              <button
                onClick={() => generateProblem(topic, seenSeeds)}
                className="mt-4 px-6 py-2 bg-stone-900 text-stone-50 font-semibold hover:bg-stone-700"
              >
                next problem →
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function buildGenerationPrompt(topic) {
  const latexNote = "Use LaTeX delimiters: $...$ for inline math (e.g., $\\sum_{i=1}^n i^2$, $T(n)$, $O(n \\log n)$). Use \\cdot for multiplication, \\Theta, \\log, \\sqrt{}, etc.";
  const prompts = {
    sums: `Generate a unique asymptotic sum problem for an algorithms exam. The student must find $(a, b)$ such that $S(n) = O(n^a \\log^b n)$ for smallest $a, b$.

${latexNote}

Pick a random kind from: polynomial $\\sum i^p$, harmonic $\\sum 1/i$, convergent $\\sum 1/i^p$ ($p>1$), geometric $\\sum c^i$ ($c<1$ or $c>1$), mixed terms.

Respond ONLY in JSON:
{
  "question": "$S(n) = \\\\sum_{i=1}^n [function]$. Find $(a, b)$ such that $S(n) = O(n^a \\\\log^b n)$ for smallest values.",
  "answer": "$(a, b) = (X, Y)$",
  "explanation": "brief reason for the answer, **using LaTeX**"
}`,
    recurrences: `Generate a unique recurrence relation problem. $T(n) = \\sum T(n/c_i) + f(n)$. Student finds $(a, b)$ such that $T(n) = O(n^a \\log^b n)$.

${latexNote}

Pick varied scenarios: root-heavy ($s<1$), balanced ($s=1$), leaves-heavy ($s>1$).

Respond ONLY in JSON:
{
  "question": "$T(n) = [recurrence]$ and $T(1) = $ constant. Find $(a, b)$ such that $T(n) = O(n^a \\\\log^b n)$ for smallest values.",
  "answer": "$(a, b) = (X, Y)$",
  "explanation": "compute $s = \\\\sum 1/c_i$, classify, derive answer"
}`,
    classification: `Generate a unique problem asking the student to either identify $(k, \\ell)$ for an $O(m^k n^\\ell \\text{polylog})$ algorithm, or write $(-1, -1)$ for NP-hard.

${latexNote}

Mix polynomial problems (BFS-based, MST, shortest path, max flow, 2-SAT) with NP-hard ones (Hamiltonian path, vertex cover, IS with input $k$, TSP).

Respond ONLY in JSON:
{
  "question": "[problem statement involving graph $G$ with $m$ edges, $n$ vertices]",
  "answer": "$(k, \\\\ell) = (X, Y)$ or $(-1, -1)$",
  "explanation": "name the algorithm or the NP-hard problem it reduces from"
}`,
    truefalse: `Generate a unique TRUE/FALSE problem about graph theory: MSTs, cuts, flows, paths, DAGs, matchings.

${latexNote}

Respond ONLY in JSON:
{
  "question": "T/F: [statement]",
  "answer": "True or False",
  "explanation": "brief reason"
}`,
    amortized: `Generate a unique amortized analysis problem. Student should find amortized cost of an operation given $f(k)$ cost of $k$-th operation.

${latexNote}

Respond ONLY in JSON:
{
  "question": "[scenario describing operations and their costs]",
  "answer": "$O(?)$",
  "explanation": "compute total cost over $n$ operations, divide"
}`,
    randomization: `Generate a unique probability/expectation problem using linearity of expectation, random graphs, or randomized algorithms.

${latexNote}

Respond ONLY in JSON:
{
  "question": "[probability scenario asking for expected value]",
  "answer": "[exact expected value or formula]",
  "explanation": "set up indicator variables and apply linearity"
}`,
  };
  return prompts[topic] || prompts.classification;
}

// ============================================================================
// WORD PROBLEMS VIEW (longer problems with structured AI grading)
// ============================================================================

const WORD_PROBLEM_TYPES = {
  reduction: {
    name: "NP-Hardness Reduction",
    description: "Prove a problem is NP-hard via reduction",
    seedProblems: [
      {
        q: "Let $G = (V, E)$ be an undirected graph. Prove that the problem of deciding whether $G$ has a spanning tree with maximum degree at most 2 is **NP-hard**.",
        rubric: "**Reduce FROM Hamiltonian Path TO Degree-2 Spanning Tree.** A degree-2 spanning tree is exactly a Hamiltonian path. **Construction:** identity map (same graph $G$). **Forward ($\\Rightarrow$):** if $G$ has Ham path $v_1 \\to \\cdots \\to v_n$, those edges form a degree-2 spanning tree. **Backward ($\\Leftarrow$):** if $G$ has degree-2 spanning tree $T$, then $T$ is connected, spans all vertices, has max degree 2, so it has 2 leaves and is a path = Ham path. Polynomial reduction; thus NP-hard.",
      },
      {
        q: "Given a directed graph $G$ and integer $k$, the LONG-PATH problem asks if $G$ has a simple path of length at least $k$. Prove LONG-PATH is **NP-hard**.",
        rubric: "**Reduce FROM Hamiltonian Path TO LONG-PATH.** **Construction:** given $G$, output $(G, k = n)$. **Forward:** $G$ has Ham path $\\Rightarrow$ $G$ has simple path of length $n \\Rightarrow$ LONG-PATH instance is yes. **Backward:** $G$ has simple path of length $\\geq n$ in graph with $n$ vertices $\\Rightarrow$ path visits all $n$ vertices $\\Rightarrow$ Ham path exists. Polynomial reduction; thus NP-hard.",
      },
    ],
  },
  algorithm: {
    name: "Algorithm Design (P)",
    description: "Design a polynomial algorithm with the 4-section structure",
    seedProblems: [
      {
        q: "Given a directed graph $G = (V, E)$ and two vertices $s, t$, design a polynomial algorithm to find the SHORTEST walk from $s$ to $t$ that uses at most $k$ edges. Provide: (1) recursive spec, (2) extraction, (3) pseudocode, (4) running time.",
        rubric: "**(1) Recursive spec:** $\\text{SUB}(v, j) = $ length of shortest walk from $s$ to $v$ using exactly $j$ edges. **(2) Extraction:** $\\min_{j \\leq k} \\text{SUB}(t, j)$. **(3) Pseudocode:** $\\text{SUB}(v, 0) = 0$ if $v = s$, else $\\infty$; $\\text{SUB}(v, j) = \\min_{(u, v) \\in E} \\text{SUB}(u, j-1) + \\ell(u, v)$. **(4) Running time:** $O(nk)$ subproblems, $O(\\text{deg})$ work each, total $O(mk)$ using DP/memoization.",
      },
      {
        q: "Given an array $A[1..n]$ of integers (possibly negative), design a polynomial algorithm that finds the maximum sum of any contiguous subarray. Use the four-section format.",
        rubric: "**(1) Recursive spec:** $\\text{SUB}(i) = $ max sum of contiguous subarray ending at index $i$. **(2) Extraction:** $\\max_i \\text{SUB}(i)$. **(3) Pseudocode:** $\\text{SUB}(1) = A[1]$; $\\text{SUB}(i) = \\max(A[i], \\text{SUB}(i-1) + A[i])$. **(4) Running time:** $O(n)$ subproblems $\\times O(1)$ each $= O(n)$ using DP. (Kadane's algorithm.)",
      },
    ],
  },
};

function WordProblemsView({ scores, updateScore }) {
  const [type, setType] = useState(null);
  const [problem, setProblem] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hints, setHints] = useState([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintLoading, setHintLoading] = useState(false);
  const [seenSeeds, setSeenSeeds] = useState(new Set());

  const startType = (t) => {
    setType(t);
    setSeenSeeds(new Set());
    generateProblem(t, new Set());
  };

  const generateProblem = async (t, seen) => {
    setLoading(true);
    setFeedback(null);
    setUserAnswer("");
    setHints([]);
    setHintsUsed(0);

    const template = WORD_PROBLEM_TYPES[t];
    const unusedSeeds = template.seedProblems.filter((_, i) => !seen.has(i));
    if (unusedSeeds.length > 0) {
      const idx = template.seedProblems.indexOf(unusedSeeds[0]);
      const newSeen = new Set(seen);
      newSeen.add(idx);
      setSeenSeeds(newSeen);
      setProblem(unusedSeeds[0]);
      setLoading(false);
      return;
    }

    // Generate via AI
    try {
      const prompt = t === "reduction"
        ? `Generate a unique NP-hardness word problem suitable for a CS algorithms final exam. The problem should ask the student to prove some computational problem is NP-hard. Pick from problems related to: graph theory (paths, cycles, partitions, colorings), set problems (cover, packing), or constraint satisfaction.

Respond ONLY in JSON:
{
  "question": "[problem statement asking student to prove X is NP-hard]",
  "rubric": "[expected reduction: which known-hard problem to reduce FROM, what the construction is, forward direction, backward direction]"
}`
        : `Generate a unique word problem asking the student to design a polynomial-time algorithm. Should be solvable by DP, divide-and-conquer, BFS/DFS, shortest path, MST, max flow, or 2-SAT. Ask the student to provide the four-section structure (recursive spec, extraction, pseudocode, running time).

Respond ONLY in JSON:
{
  "question": "[problem statement asking for an algorithm with 4-section format]",
  "rubric": "[ideal answer covering all 4 sections]"
}`;

      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 1500,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
      const cleaned = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setProblem({ q: parsed.question, rubric: parsed.rubric });
    } catch (e) {
      const fallbackIdx = Math.floor(Math.random() * template.seedProblems.length);
      setProblem(template.seedProblems[fallbackIdx]);
    }
    setLoading(false);
  };

  const submitAnswer = async () => {
    if (!userAnswer.trim()) return;
    setLoading(true);

    try {
      const prompt = `You are grading a word problem on a CS algorithms exam.

Problem: ${problem.q}

Student answer:
${userAnswer}

Rubric / expected solution:
${problem.rubric}

Grade this on a 0-10 scale. Be reasonably strict but fair — partial credit is fine.

Look for:
- For NP-hardness reductions: correct direction (FROM hard problem TO new problem), explicit forward and backward direction proofs, polynomial-time construction
- For algorithm design: clear recursive spec, base cases, recurrence, running time analysis, mention of DP/memoization

Respond ONLY in JSON:
{
  "score": [number 0-10],
  "strengths": "what the student did well",
  "weaknesses": "what's missing or wrong",
  "feedback": "concrete advice for improvement, 2-3 sentences"
}`;
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 800,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
      const cleaned = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setFeedback(parsed);
      // Track word problems as scaled to /10
      const fractionalCorrect = parsed.score / 10;
      updateScore(`wp_${type}`, 1, fractionalCorrect);
    } catch (e) {
      setFeedback({
        score: 0,
        strengths: "AI grading failed.",
        weaknesses: "—",
        feedback: "Compare your answer to the rubric: " + problem.rubric,
      });
    }
    setLoading(false);
  };

  const requestHint = async () => {
    if (hintsUsed >= 5) return;
    setHintLoading(true);

    try {
      const hintLevel = hintsUsed + 1;
      const prompt = `You are tutoring a CS student on this word problem:

Question: ${problem.q}
Rubric: ${problem.rubric}

The student has received ${hintsUsed} hints. Give hint #${hintLevel} of 5.

Hint progression:
- Level 1: Identify what kind of problem this is (NP-hard? Use DP? 2-SAT?). Don't reveal specifics.
- Level 2: Suggest the technique or which known problem to reduce from
- Level 3: Outline the construction or recursive spec setup
- Level 4: Most details, but leave the proof/runtime for student
- Level 5: Nearly the full answer

Respond ONLY with the hint text. 2-4 sentences.`;
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 400,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
      setHints([...hints, text]);
      setHintsUsed(hintsUsed + 1);
    } catch (e) {
      setHints([...hints, "Hint unavailable."]);
      setHintsUsed(hintsUsed + 1);
    }
    setHintLoading(false);
  };

  if (!type) {
    return (
      <div>
        <h1 className="text-4xl font-black mb-2" style={{ fontFamily: "'Fraunces', serif" }}>word problems</h1>
        <p className="text-stone-600 mb-8">longer problems graded on a 0-10 scale by AI. focus on writing the rigid 4-section structure.</p>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(WORD_PROBLEM_TYPES).map(([key, template]) => {
            const s = scores[`wp_${key}`];
            const avgScore = s && s.attempts > 0 ? (s.correct / s.attempts * 10).toFixed(1) : null;
            return (
              <button
                key={key}
                onClick={() => startType(key)}
                className="border-2 border-stone-900 p-5 text-left bg-white hover:bg-amber-50 transition-colors"
              >
                <div className="font-bold text-lg">{template.name}</div>
                <div className="text-xs text-stone-500 mt-1">{template.description}</div>
                {avgScore !== null && (
                  <div className="text-sm font-mono mt-2">avg: {avgScore}/10 ({s.attempts} attempts)</div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => { setType(null); setProblem(null); setFeedback(null); }} className="text-sm text-stone-600 hover:text-stone-900 mb-6">
        ← back to types
      </button>

      <h1 className="text-3xl font-black mb-6" style={{ fontFamily: "'Fraunces', serif" }}>{WORD_PROBLEM_TYPES[type].name}</h1>

      {loading && !problem ? (
        <div className="text-stone-500 italic">generating problem...</div>
      ) : problem ? (
        <div className="space-y-6">
          <div className="border-2 border-stone-900 bg-white p-6">
            <div className="text-xs uppercase tracking-widest text-stone-500 mb-3">problem</div>
            <RichText text={problem.q} className="text-base leading-relaxed" />
          </div>

          {!feedback && (
            <div className="space-y-3">
              <textarea
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder={type === "reduction"
                  ? "Reduction direction: FROM [hard problem] TO [this problem].\nConstruction: ...\nForward direction (X-yes => Y-yes): ...\nBackward direction (Y-yes => X-yes): ..."
                  : "1. Recursive spec: SUB(...) = ...\n2. Final answer: ...\n3. Pseudocode: ...\n4. Running time: ..."}
                className="w-full border-2 border-stone-300 focus:border-stone-900 outline-none p-4 font-mono text-sm"
                rows={12}
              />
              <div className="flex gap-3 items-center">
                <button
                  onClick={submitAnswer}
                  disabled={loading || !userAnswer.trim()}
                  className="px-6 py-3 bg-stone-900 text-stone-50 font-semibold hover:bg-stone-700 disabled:opacity-40"
                >
                  {loading ? "grading..." : "submit for grading"}
                </button>
                <button
                  onClick={requestHint}
                  disabled={hintsUsed >= 5 || hintLoading}
                  className="px-6 py-3 border-2 border-amber-700 text-amber-700 font-semibold hover:bg-amber-700 hover:text-stone-50 disabled:opacity-40"
                >
                  {hintLoading ? "..." : `hint (${hintsUsed}/5)`}
                </button>
              </div>
            </div>
          )}

          {hints.length > 0 && (
            <div className="space-y-2">
              {hints.map((h, i) => (
                <div key={i} className="border-l-4 border-amber-700 bg-amber-50 p-4">
                  <div className="text-xs uppercase tracking-widest text-amber-700 mb-2">hint {i + 1}/5</div>
                  <RichText text={h} />
                </div>
              ))}
            </div>
          )}

          {feedback && (
            <div className={`border-2 p-6 ${feedback.score >= 7 ? "border-green-700 bg-green-50" : feedback.score >= 4 ? "border-amber-700 bg-amber-50" : "border-red-700 bg-red-50"}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="text-xs uppercase tracking-widest">graded</div>
                <div className="text-4xl font-black" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{feedback.score}/10</div>
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="font-bold text-xs uppercase tracking-wide mb-1 text-green-800">strengths</div>
                  <RichText text={feedback.strengths} />
                </div>
                <div>
                  <div className="font-bold text-xs uppercase tracking-wide mb-1 text-red-800">weaknesses</div>
                  <RichText text={feedback.weaknesses} />
                </div>
                <div>
                  <div className="font-bold text-xs uppercase tracking-wide mb-1">advice</div>
                  <RichText text={feedback.feedback} />
                </div>
              </div>
              <div className="text-sm border-t border-stone-300 pt-4 mt-4">
                <div className="font-semibold mb-1">expected solution outline:</div>
                <RichText text={problem.rubric} className="text-stone-700" />
              </div>
              <button
                onClick={() => generateProblem(type, seenSeeds)}
                className="mt-4 px-6 py-2 bg-stone-900 text-stone-50 font-semibold hover:bg-stone-700"
              >
                next problem →
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
