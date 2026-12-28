definitions
item {
rate,
qty : item QTY
disc : discount (use percentage value),
adj : adjustment (+/-)
tax (user percentage value)
s-rate : actual amount to be paid for each item
}

bx-disc1 :before tax bill discount 1 (use percentage value)
bx-disc2 :before tax bill discount 2 (use percentage value, applied sequentially on result after bx-disc1)
bx-adj :before tax bill adjustment
bx-add : before tax bill additions
bill-tax : bill tax (use percentage value)
ax-disc1 : after tax bill discount 1 (use percentage value)
ax-disc2 : after tax bill discount 2 (use percentage value, applied sequentially on result after ax-disc1)
ax-adj : after tax bill adjustment
ax-add : after tax bill additions
tba: total bill amount

tax.included => item.tax is ignored
tax.excluded => bill.tax is ignored

Calculate Total bill amount :

if (tax.included){
item.item-total = ((item.rate \* item.qty) - item.disc) + adj
base-total = SumForItems(item-total)
before-tax-after-disc1 = base-total \* (1 - bx-disc1/100)
before-tax-after-disc2 = before-tax-after-disc1 \* (1 - bx-disc2/100)
before-tax-total = before-tax-after-disc2 - bx-adj + bx-add
tax-included-total = before-tax-total + bill-tax
item.item-propotion = item.item-total/base-total

} else {
item.item-total-without-item-tax = ((item.rate \* item.qty) - item.disc) + adj
base-total-without-item-tax = SumForItems(item-total)
before-tax-after-disc1 = base-total-without-item-tax \* (1 - bx-disc1/100)
before-tax-after-disc2 = before-tax-after-disc1 \* (1 - bx-disc2/100)
base-total-without-item-tax-after-disc-adj = before-tax-after-disc2 - bx-adj + bx-add
item.item-total = (((item.rate \* item.qty) - item.disc) + adj) + item.tax
base-total = SumForItems(item-total)
item.item-propotion = item-total/base-total
tax-included-total = SumForItems((base-total-without-item-tax-after-disc-adj \* item-total-without-item-tax/base-total-without-item-tax) \* (1 + item.tax/100))

}

after-tax-after-disc1 = tax-included-total \* (1 - ax-disc1/100)
after-tax-after-disc2 = after-tax-after-disc1 \* (1 - ax-disc2/100)
tba = after-tax-after-disc2 - ax-adj + ax-add

item.s-rate = tba \* item.item-proportion / item.qty

note : \* means multiplication, the variable names used here is not exact names of the fields if any doubt please ask

case 1:
item count 1, item qty 1,
item.rate = 1500
item.tax = 5%
tax is exclusive
before tax discount 1 = 10%
before tax discount 2 = 10%

Step-by-step calculation (tax exclusive):

1. item.item-total-without-item-tax = ((item.rate _ item.qty) - item.disc) + adj
   = ((1500 _ 1) - 0) + 0 = 1500

2. base-total-without-item-tax = SumForItems(item-total) = 1500

3. before-tax-after-disc1 = base-total-without-item-tax _ (1 - bx-disc1/100)
   = 1500 _ (1 - 10/100) = 1500 \* 0.9 = 1350

4. before-tax-after-disc2 = before-tax-after-disc1 _ (1 - bx-disc2/100)
   = 1350 _ (1 - 10/100) = 1350 \* 0.9 = 1215

5. base-total-without-item-tax-after-disc-adj = before-tax-after-disc2 - bx-adj + bx-add
   = 1215 - 0 + 0 = 1215

6. item.item-total = (((item.rate _ item.qty) - item.disc) + adj) + item.tax
   = (((1500 _ 1) - 0) + 0) + (1500 \* 5/100) = 1500 + 75 = 1575

7. base-total = SumForItems(item-total) = 1575

8. item.item-propotion = item-total/base-total = 1575/1575 = 1

9. tax-included-total = SumForItems((base-total-without-item-tax-after-disc-adj _ item-total-without-item-tax/base-total-without-item-tax) _ (1 + item.tax/100))
   item.proportion = item.item-total-without-item-tax/base-total-without-item-tax = 1500/1500 = 1
   discounted-base = base-total-without-item-tax-after-disc-adj _ item.proportion = 1215 _ 1 = 1215
   tax-included-total = discounted-base _ (1 + item.tax/100) = 1215 _ (1 + 5/100) = 1215 \_ 1.05 = 1275.75

10. after-tax-after-disc1 = tax-included-total _ (1 - ax-disc1/100)
    = 1275.75 _ (1 - 0/100) = 1275.75

11. after-tax-after-disc2 = after-tax-after-disc1 _ (1 - ax-disc2/100)
    = 1275.75 _ (1 - 0/100) = 1275.75

12. tba = after-tax-after-disc2 - ax-adj + ax-add
    = 1275.75 - 0 + 0 = 1275.75

13. item.s-rate = tba _ item.item-proportion / item.qty
    = 1275.75 _ 1 / 1 = 1275.75

Final result: tba = 1275.75, item.s-rate = 1275.75

case 2 :
item count 2,
item1.rate = 3000
item1.qty = 1
item1.tax = 5%
item2.rate = 1500
item2.qty = 1
item2.tax = 0
tax is exclusive

Step-by-step calculation (tax exclusive):

1. item1.item-total-without-item-tax = ((item1.rate _ item1.qty) - item1.disc) + item1.adj
   = ((3000 _ 1) - 0) + 0 = 3000

2. item2.item-total-without-item-tax = ((item2.rate _ item2.qty) - item2.disc) + item2.adj
   = ((1500 _ 1) - 0) + 0 = 1500

3. base-total-without-item-tax = SumForItems(item-total-without-item-tax) = 3000 + 1500 = 4500

4. before-tax-after-disc1 = base-total-without-item-tax _ (1 - bx-disc1/100)
   = 4500 _ (1 - 0/100) = 4500 \* 1 = 4500

5. before-tax-after-disc2 = before-tax-after-disc1 _ (1 - bx-disc2/100)
   = 4500 _ (1 - 0/100) = 4500 \* 1 = 4500

6. base-total-without-item-tax-after-disc-adj = before-tax-after-disc2 - bx-adj + bx-add
   = 4500 - 0 + 0 = 4500

7. item1.item-total = (((item1.rate _ item1.qty) - item1.disc) + item1.adj) + item1.tax
   = (((3000 _ 1) - 0) + 0) + (3000 \* 5/100) = 3000 + 150 = 3150

8. item2.item-total = (((item2.rate _ item2.qty) - item2.disc) + item2.adj) + item2.tax
   = (((1500 _ 1) - 0) + 0) + (1500 \* 0/100) = 1500 + 0 = 1500

9. base-total = SumForItems(item-total) = 3150 + 1500 = 4650

10. item1.item-proportion = item1.item-total/base-total = 3150/4650 = 0.6774193548...

11. item2.item-proportion = item2.item-total/base-total = 1500/4650 = 0.3225806451...

12. tax-included-total = SumForItems((base-total-without-item-tax-after-disc-adj _ item-total-without-item-tax/base-total-without-item-tax) _ (1 + item.tax/100))
    item1.proportion = item1.item-total-without-item-tax/base-total-without-item-tax = 3000/4500 = 0.666666...
    item1.discounted-base = base-total-without-item-tax-after-disc-adj _ item1.proportion = 4500 _ 0.666666 = 3000
    item1.tax-included = item1.discounted-base _ (1 + item1.tax/100) = 3000 _ (1 + 5/100) = 3000 \_ 1.05 = 3150

    item2.proportion = item2.item-total-without-item-tax/base-total-without-item-tax = 1500/4500 = 0.333333...
    item2.discounted-base = base-total-without-item-tax-after-disc-adj _ item2.proportion = 4500 _ 0.333333 = 1500
    item2.tax-included = item2.discounted-base _ (1 + item2.tax/100) = 1500 _ (1 + 0/100) = 1500 \_ 1.0 = 1500

    tax-included-total = item1.tax-included + item2.tax-included = 3150 + 1500 = 4650

13. after-tax-after-disc1 = tax-included-total _ (1 - ax-disc1/100)
    = 4650 _ (1 - 0/100) = 4650

14. after-tax-after-disc2 = after-tax-after-disc1 _ (1 - ax-disc2/100)
    = 4650 _ (1 - 0/100) = 4650

15. tba = after-tax-after-disc2 - ax-adj + ax-add
    = 4650 - 0 + 0 = 4650

16. item1.s-rate = tba _ item1.item-proportion / item1.qty
    = 4650 _ 0.6774193548 / 1 = 3150

17. item2.s-rate = tba _ item2.item-proportion / item2.qty
    = 4650 _ 0.3225806451 / 1 = 1500

Final result: tba = 4650, item1.s-rate = 3150, item2.s-rate = 1500
