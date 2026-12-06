---
title: "Excel 2007 calculated 850*77.1 correctly and displayed 100,000"
dek: "A change to Excel 2007's calculation logic broke the routine that turns a stored floating-point number into the text shown in a cell. Twelve of the roughly 9.2 quintillion values Excel can store, all just below 65,535 or 65,536, were displayed wrongly, so 65,535 showed up as 100,000."
belief: "Microsoft said the calculation itself was correct, and it was: the stored value was 65,535. The bug was in turning that value into text."
date: 2007-09-25
published: 2026-12-06
company: Microsoft
kind: bug
topics: [software-bug]
stack: [excel, floating-point, ieee-754]
impact: "Excel 2007 and Excel Services 2007 displayed 100,000 instead of 65,535 (and similar wrong values near 65,536) for 12 specific floating-point results, such as =850*77.1."
rule: "Formatting is part of correctness. Test the value a user sees, not only the value in memory, and test the edges of every number-to-text path with values that come out of arithmetic, not values typed in."
postmortem: http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx
sources: [http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx, https://learn.microsoft.com/en-us/archive/blogs/nickmac/fix-for-issue-in-excel-2007-involving-calculation-of-numbers-around-65535]
---

# Excel 2007 calculated 850*77.1 correctly and displayed 100,000

In September 2007, someone typed `=850*77.1` into Excel 2007. The answer is 65,535. Excel showed 100,000.

Microsoft's Excel team was [alerted on the evening of 24 September](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx) and posted an explanation the next night. Its headline claim was reassuring and, mostly, true: the calculation was right. The number stored in memory was 65,535. What was wrong was ["only in the result that is shown in the sheet"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx).

For a spreadsheet, that distinction is thinner than it sounds. The cell is the product. And as readers quickly showed in the comments, the wrong text didn't always stay on the screen.

## What happened

From the Excel team's [post of 25 September 2007](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx), written by David Gainer:

- The first report was `=77.1*850` returning 100,000 instead of 65,535.
- More reports followed, mostly multiplications: `=5.1*12850`, `=10.2*6425`, `=20.4*3212.5`.
- Microsoft's testing showed the problem ["really didn't have anything do to with multiplication"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). It showed up in many, but not all, calculations that should produce 65,535. `=65535*1` and `=16383.75*4` were fine.
- A similar effect appeared with 65,536.
- Only Excel 2007 (and Excel Services 2007) was affected, ["not previous versions"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx).

On 10 October 2007 Microsoft announced [hotfix packages, dated 9 October, for Excel 2007 and for Excel Services in Office SharePoint Server 2007](https://learn.microsoft.com/en-us/archive/blogs/nickmac/fix-for-issue-in-excel-2007-involving-calculation-of-numbers-around-65535).

## What the engineers believed

The team's belief is visible in how they described the bug: the issue ["is actually not in the calculation itself"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). Excel had been [changing its calculation logic in the Office 2007 time frame](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx), and a calculation engine is what you'd naturally test hardest: does the formula produce the right number?

It did. Gainer explained in the comments that if you check the cell's value from VBA, [it will be 65535](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). The bug lived ["in the function that takes that value and formats it to be displayed on the screen"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx).

One commenter on the post guessed at how it got through: if it's a presentation issue, ["any value-based test will pass"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). Microsoft didn't confirm or deny that in the post, but it's the natural reading. Tests that compare computed values would all be green.

## What was actually going on

### Excel stores binary floating-point numbers

*Background, standard to IEEE 754 doubles, which Excel uses:* most decimal fractions can't be stored exactly in binary. 77.1 is stored as the nearest binary value, which is a tiny bit off. Multiply it by 850 and the result is not exactly 65,535 but a double extremely close to it.

Normally that's invisible. Excel works to 15 significant digits, so a result a hair below 65,535 is normally shown as 65535. The "number to text" step does real work: it decides how many digits to keep, rounds, and carries.

### Twelve values out of 9.2 quintillion

Microsoft was precise about which values were affected. Of the [9.214*10^18 different floating point numbers](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx) Excel 2007 can store, there were:

- [6 floating point numbers between 65534.99999999995 and 65535](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx), and
- 6 between 65535.99999999995 and 65536

that triggered the bug. You [can't type these numbers in directly](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx), because Excel rounds input to 15 digits. They only arise as the result of a calculation. That also explains why `=65535*1` was fine: it produces exactly 65,535, not one of the twelve values just below it.

Microsoft didn't publish the faulty code. *Our interpretation:* the twelve values are the ones that sit just under a boundary and must round *up* to an integer when shown at 15 digits. 65,536 is 2^16 and 65,535 is 2^16 − 1, so these values sit right next to a power-of-two boundary, where rounding up carries into a new digit pattern. Something in the new formatting path handled that carry wrongly for those inputs and produced 100000 rather than 65535. (The specific numbers 65,535 and 65,536 are Microsoft's; the rounding-carry explanation is ours.)

```diagram
title: value right, text wrong
flow: =850*77.1 -> double just below 65535 -> stored correctly
flow!: format for display -> rounding carry bug -> cell shows 100000
note: only 12 of ~9.2 quintillion doubles hit the bad path
```

### "Any calculations based off that cell will be accurate"... mostly

Microsoft's post said that if A1 contains `=850*77.1` and A2 contains `=A1*2`, [A2 returns the correct 131,070](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). The stored value is right, so downstream math is right.

Readers pushed back within hours, in the post's comments:

- One showed that `=A1+1` [returns 100,001, not 65,536](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx). That's consistent with the display theory: A1+1 lands on one of the bad values near 65,536 and is also displayed wrong. But to a user, it looks like the error propagated.
- The same commenter reported that a filter on the column [treated the values as 100,000](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx), not 65,535. Microsoft didn't explain this; our reading is that the filter was working from the formatted value, which would turn a display bug into a data bug.
- Another reported that `=ROUND(850*77.1,2)*2` [rounded it to 100K, "making that permanent"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx).

These are reader reports, not Microsoft findings, but they make the real point: anything in the product that reads the formatted text, rather than the stored double, inherits the bug. In a spreadsheet that's a lot of things.

## How they fixed it

Microsoft said it had a fix and was in ["the final phases of a broad test pass"](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx) to make sure the fix worked and didn't introduce other calculation issues. The fix then had to go through the official build lab and onto a download site.

The update shipped as hotfix packages dated [October 9, 2007](https://learn.microsoft.com/en-us/archive/blogs/nickmac/fix-for-issue-in-excel-2007-involving-calculation-of-numbers-around-65535), one for Excel 2007 (KB 943075) and one for Excel Services in Office SharePoint Server 2007 (KB 943076).

## What changed afterwards

Neither source describes process changes, and we won't invent any. What the episode left behind is a well-known example of a fact developers usually learn the hard way: converting a binary double to the shortest correct decimal string is a hard algorithm, and the boundaries where rounding carries are exactly where bugs hide.

It's also a good example of a vendor communicating well under pressure. Microsoft was alerted on an evening and published, the next night, the exact count of affected values, the reason you couldn't type them in, and a fix plan. The precision of "12 out of 9.214*10^18" let readers reason about their own exposure. Readers also found cases, like filters, where the first framing ("the stored value is right") was too optimistic.

## The rule

The value the user sees is part of your output, so test it. A calculation engine with perfect values and a formatter with one bad edge case is, from the outside, a calculator that gets the wrong answer.

When you test number formatting, don't test with values a person would type. Test with values that come out of arithmetic, especially the ones just below powers of two and powers of ten, where rounding has to carry. And find every consumer that reads the formatted form instead of the raw value, because a display bug becomes a data bug the moment something filters, sorts or parses that text.

## Sources

- [David Gainer, "Calculation Issue Update", Microsoft Excel team blog, 25 September 2007 (archived), including reader comments](http://web.archive.org/web/20100606054154/http://blogs.msdn.com:80/b/excel/archive/2007/09/25/calculation-issue-update.aspx): Microsoft's official description of the bug, the 12 affected values, the regression from 2007 calculation-logic changes, and the fix plan. Reader comments with the `=A1+1`, filter and `ROUND` reports.
- ["Fix for issue in Excel 2007 involving calculation of numbers around 65,535", Microsoft blog (archived on Microsoft Learn), 10 October 2007](https://learn.microsoft.com/en-us/archive/blogs/nickmac/fix-for-issue-in-excel-2007-involving-calculation-of-numbers-around-65535): announcement of the 9 October 2007 hotfix packages (KB 943075 and KB 943076).
