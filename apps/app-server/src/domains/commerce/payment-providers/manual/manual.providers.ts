import { ProviderField, defineProvider } from '../payment-provider.types';
import { PaymentProviderKey, PaymentProviderKind } from '@academyos/enums';

const instructions: ProviderField = {
  key: 'instructions',
  label: 'تعليمات إضافية',
  type: 'textarea',
  required: false,
  placeholder: 'مثال: التحويل من رقم مسجّل باسم الطالب',
  help: 'تظهر للطالب أسفل بيانات التحويل.',
  public: true,
};

export const TRANSFER_CODE_FIELD = 'transferCode';

const transferCode: ProviderField = {
  key: TRANSFER_CODE_FIELD,
  label: 'كود التحويل',
  type: 'text',
  required: false,
  placeholder: 'مثال: MATH3',
  help: 'اختياري. إن كتبته فسيراه الطالب ويجب أن يكتبه في خانة الملاحظة عند إرسال إثبات التحويل.',
  ltr: true,
  public: true,
};

const accountName: ProviderField = {
  key: 'accountName',
  label: 'اسم صاحب الحساب',
  type: 'text',
  required: false,
  help: 'ليتأكّد الطالب من أنه يحوّل إلى الشخص الصحيح.',
  public: true,
};

export const WALLET_PROVIDER = defineProvider({
  key: PaymentProviderKey.WALLET,
  kind: PaymentProviderKind.MANUAL,
  name: 'محفظة إلكترونية',
  tagline: 'فودافون كاش · اتصالات كاش · أورنج كاش',
  description: 'يحوّل الطالب إلى رقم محفظتك ويرفع إثبات التحويل، ثم تراجعه أنت وتفعّل الاشتراك.',
  markets: ['مصر'],
  brand: { color: '#E60000', mark: 'م' },
  logo: '/payment-logos/wallet.svg',
  singleton: false,
  fields: [
    {
      key: 'walletName',
      label: 'المحفظة',
      type: 'select',
      required: true,
      options: [
        { value: 'فودافون كاش', label: 'فودافون كاش' },
        { value: 'اتصالات كاش', label: 'اتصالات كاش' },
        { value: 'أورنج كاش', label: 'أورنج كاش' },
        { value: 'وي باي', label: 'وي باي' },
      ],
      public: true,
    },
    { key: 'number', label: 'رقم المحفظة', type: 'text', required: true, placeholder: '010xxxxxxxx', ltr: true, public: true },
    accountName,
    transferCode,
    instructions,
  ],
});

export const INSTAPAY_PROVIDER = defineProvider({
  key: PaymentProviderKey.INSTAPAY,
  kind: PaymentProviderKind.MANUAL,
  name: 'إنستاباي',
  tagline: 'تحويل لحظي من أي بنك',
  description: 'يحوّل الطالب عبر إنستاباي إلى عنوانك أو رقمك ويرفع إثبات التحويل.',
  markets: ['مصر'],
  brand: { color: '#5B2A86', mark: 'إ' },
  logo: '/payment-logos/instapay.png',
  singleton: true,
  fields: [
    {
      key: 'address',
      label: 'عنوان الدفع أو الرقم',
      type: 'text',
      required: true,
      placeholder: 'name@instapay',
      ltr: true,
      public: true,
    },
    accountName,
    transferCode,
    instructions,
  ],
});

export const BANK_TRANSFER_PROVIDER = defineProvider({
  key: PaymentProviderKey.BANK_TRANSFER,
  kind: PaymentProviderKind.MANUAL,
  name: 'تحويل بنكي',
  tagline: 'إيداع أو تحويل على حسابك',
  description: 'للمبالغ الكبيرة أو للطلاب الذين يدفعون من حساب بنكي.',
  markets: ['مصر', 'الخليج'],
  brand: { color: '#1E40AF', mark: 'ب' },
  logo: '/payment-logos/bank-transfer.svg',
  singleton: false,
  fields: [
    { key: 'bankName', label: 'البنك', type: 'text', required: true, public: true },
    { ...accountName, required: true },
    { key: 'accountNumber', label: 'رقم الحساب أو IBAN', type: 'text', required: true, ltr: true, public: true },
    transferCode,
    instructions,
  ],
});
