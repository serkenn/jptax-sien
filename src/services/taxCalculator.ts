import { AppSettings, JournalEntry, SalaryIncome, TaxCalculationResult } from '../types';

/**
 * 令和2年分以降の給与所得控除額を計算
 */
export function calculateSalaryDeduction(paymentAmount: number): number {
  if (paymentAmount <= 0) return 0;
  if (paymentAmount <= 550000) {
    return paymentAmount;
  } else if (paymentAmount <= 1625000) {
    return 550000;
  } else if (paymentAmount <= 1800000) {
    return Math.floor(paymentAmount * 0.4 - 100000);
  } else if (paymentAmount <= 3600000) {
    return Math.floor(paymentAmount * 0.3 + 80000);
  } else if (paymentAmount <= 6600000) {
    return Math.floor(paymentAmount * 0.2 + 440000);
  } else if (paymentAmount <= 8500000) {
    return Math.floor(paymentAmount * 0.1 + 1100000);
  } else {
    return 1950000;
  }
}

/**
 * 所得税の超過累進税率と控除額
 */
export function calculateIncomeTax(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0;
  
  // 1,000円未満切り捨て
  const base = Math.floor(taxableIncome / 1000) * 1000;
  
  if (base <= 1949000) {
    return Math.floor(base * 0.05);
  } else if (base <= 3299000) {
    return Math.floor(base * 0.10 - 97500);
  } else if (base <= 6949000) {
    return Math.floor(base * 0.20 - 427500);
  } else if (base <= 8999000) {
    return Math.floor(base * 0.23 - 636000);
  } else if (base <= 17999000) {
    return Math.floor(base * 0.33 - 1536000);
  } else if (base <= 39999000) {
    return Math.floor(base * 0.40 - 2796000);
  } else {
    return Math.floor(base * 0.45 - 4796000);
  }
}

/**
 * 総合確定申告税額シミュレーション計算
 */
export function calculateTaxes(
  entries: JournalEntry[],
  salaryIncomes: SalaryIncome[],
  settings: AppSettings
): TaxCalculationResult {
  // 1. 事業の収入と経費（家事按分を適用）
  let businessGrossRevenue = 0;
  let businessExpenses = 0;

  for (const entry of entries) {
    const ratio = entry.apportionmentRatio != null ? entry.apportionmentRatio / 100 : 1;
    const effectiveAmount = Math.round(entry.amount * ratio);

    if (entry.category === 'income') {
      businessGrossRevenue += effectiveAmount;
    } else if (entry.category === 'expense') {
      businessExpenses += effectiveAmount;
    }
  }

  // 青色申告特別控除前の事業所得
  const businessIncomeBeforeDeduction = businessGrossRevenue - businessExpenses;

  // 青色申告特別控除
  let maxBlueDeduction = 0;
  if (settings.taxReturnStyle === 'blue_65') {
    maxBlueDeduction = 650000;
  } else if (settings.taxReturnStyle === 'blue_55') {
    maxBlueDeduction = 550000;
  } else if (settings.taxReturnStyle === 'blue_10') {
    maxBlueDeduction = 100000;
  } else {
    maxBlueDeduction = 0;
  }

  // 特別控除は所得額が上限（赤字の場合は適用なし）
  let blueReturnDeduction = 0;
  let businessNetIncome = 0;

  if (businessIncomeBeforeDeduction > 0) {
    blueReturnDeduction = Math.min(businessIncomeBeforeDeduction, maxBlueDeduction);
    businessNetIncome = businessIncomeBeforeDeduction - blueReturnDeduction;
  } else {
    // 事業所得が赤字の場合（他の所得と損益通算可能）
    businessNetIncome = businessIncomeBeforeDeduction;
  }

  // 2. 給与所得の計算（複数バイト先対応）
  let salaryTotalPayment = 0;
  let totalSalaryWithholding = 0;
  let totalSalarySocialInsurance = 0;

  for (const s of salaryIncomes) {
    salaryTotalPayment += s.paymentAmount;
    totalSalaryWithholding += s.withholdingTax;
    totalSalarySocialInsurance += s.socialInsurance;
  }

  const salaryDeduction = calculateSalaryDeduction(salaryTotalPayment);
  const salaryIncome = Math.max(0, salaryTotalPayment - salaryDeduction);

  // 3. 合計所得金額（事業所得 + 給与所得の損益通算）
  const aggregatedIncome = businessNetIncome + salaryIncome;
  const totalAggregateIncome = Math.max(0, aggregatedIncome);

  // 4. 所得控除
  // 基礎控除（合計所得2400万円以下は48万円）
  const basicDeduction = totalAggregateIncome <= 24000000 ? 480000 : 0;
  
  // 社会保険料控除（給与天引き + 個人払い）
  const socialInsuranceTotal = totalSalarySocialInsurance + (settings.socialInsuranceDeduction || 0);

  // 扶養控除（一般扶養38万円×人数）
  const dependentDeduction = (settings.dependentCount || 0) * 380000;

  // ふるさと納税控除（自己負担2,000円）
  const furusatoDeduction = Math.max(0, (settings.furusatoTax || 0) - 2000);

  // 医療費控除（10万円または総所得5%のいずれか低い方を超える部分）
  const medicalThreshold = Math.min(100000, Math.floor(totalAggregateIncome * 0.05));
  const medicalDeduction = Math.max(0, (settings.medicalDeduction || 0) - medicalThreshold);

  const deductionTotal = 
    basicDeduction +
    socialInsuranceTotal +
    (settings.spouseDeduction || 0) +
    dependentDeduction +
    (settings.idecoDeduction || 0) +
    (settings.lifeInsuranceDeduction || 0) +
    (settings.earthquakeInsuranceDeduction || 0) +
    furusatoDeduction +
    medicalDeduction;

  // 5. 課税所得金額（千円未満切り捨て）
  const rawTaxable = totalAggregateIncome - deductionTotal;
  const taxableIncome = rawTaxable > 0 ? Math.floor(rawTaxable / 1000) * 1000 : 0;

  // 6. 税額計算
  const calculatedIncomeTax = calculateIncomeTax(taxableIncome);
  // 復興特別所得税（基準所得税額の2.1%）
  const reconstructionTax = Math.floor(calculatedIncomeTax * 0.021);
  // 合計所得税額（100円未満切捨）
  const totalIncomeTax = Math.floor((calculatedIncomeTax + reconstructionTax) / 100) * 100;

  // 7. 源泉徴収税額の合計と納税/還付額
  const totalWithholdingTax = totalSalaryWithholding;
  const finalTaxDueOrRefund = totalIncomeTax - totalWithholdingTax;

  // 8. 住民税（概算: 課税所得×10% + 均等割約5000円）
  const estimatedResidentTax = taxableIncome > 0 ? Math.floor(taxableIncome * 0.10) + 5000 : 0;

  return {
    businessGrossRevenue,
    businessExpenses,
    businessIncomeBeforeDeduction,
    blueReturnDeduction,
    businessNetIncome,
    salaryTotalPayment,
    salaryDeduction,
    salaryIncome,
    totalAggregateIncome,
    basicDeduction,
    socialInsuranceTotal,
    deductionTotal,
    taxableIncome,
    calculatedIncomeTax,
    reconstructionTax,
    totalIncomeTax,
    totalWithholdingTax,
    finalTaxDueOrRefund,
    estimatedResidentTax,
  };
}
