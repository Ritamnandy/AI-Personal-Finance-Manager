
// mail/mail.templates.ts
const APP_NAME = 'AI Personal Finance Manager'; // TODO: change to your final app name
const BRAND_COLOR = '#0f766e'; // teal
const SUCCESS_COLOR = '#16a34a';
const WARNING_COLOR = '#d97706';
const DANGER_COLOR = '#dc2626';
const SUPPORT_EMAIL = 'support@yourfinanceapp.com'; // TODO: change
const APP_URL = 'https://yourfinanceapp.com'; // TODO: change
const DEFAULT_CURRENCY = 'USD'; // TODO: or pass the user's currency per email

export const escapeHtml = ( value: string | null = '' ): string =>
    ( value ?? '' )
        .replace( /&/g, '&amp;' )
        .replace( /</g, '&lt;' )
        .replace( />/g, '&gt;' )
        .replace( /"/g, '&quot;' )
        .replace( /'/g, '&#39;' );

export const formatMoney = ( amount: number, currency = DEFAULT_CURRENCY ): string =>
    new Intl.NumberFormat( 'en-US', { style: 'currency', currency } ).format( amount );

// ---------- Building blocks ----------

const button = ( href: string, label: string, color = BRAND_COLOR ) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0;">
    <tr>
      <td align="center" bgcolor="${ color }" style="border-radius:8px;">
        <a href="${ escapeHtml( href ) }" target="_blank"
           style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;
                  color:#ffffff;text-decoration:none;border-radius:8px;">
          ${ escapeHtml( label ) }
        </a>
      </td>
    </tr>
  </table>`;

const otpBox = ( otp: string ) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:28px 0;">
    <tr>
      <td align="center" style="background:#f0fdfa;border:1px dashed #5eead4;border-radius:8px;padding:20px;">
        <span style="font-family:'Courier New',monospace;font-size:34px;font-weight:700;
                     letter-spacing:10px;color:#111827;">${ escapeHtml( otp ) }</span>
      </td>
    </tr>
  </table>`;

const layout = (
    title: string,
    preheader: string,
    content: string,
) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${ escapeHtml( title ) }</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <!-- Hidden preheader text shown in inbox preview -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${ escapeHtml( preheader ) }</div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
               style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;
                      box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td align="center" style="background:${ BRAND_COLOR };padding:28px 24px;">
              <span style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">&#128176; ${ APP_NAME }</span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 32px;color:#374151;font-size:16px;line-height:1.6;">
              ${ content }
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px 28px;border-top:1px solid #e5e7eb;color:#9ca3af;font-size:12px;line-height:1.6;text-align:center;">
              Need help? Contact us at
              <a href="mailto:${ SUPPORT_EMAIL }" style="color:${ BRAND_COLOR };text-decoration:none;">${ SUPPORT_EMAIL }</a><br />
              ${ APP_NAME } provides general information and AI-generated insights, not professional financial advice.<br />
              &copy; ${ new Date().getFullYear() } ${ APP_NAME }. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const h1 = ( text: string ) =>
    `<h1 style="margin:0 0 16px;font-size:24px;font-weight:700;color:#111827;">${ text }</h1>`;
const p = ( text: string ) => `<p style="margin:0 0 16px;">${ text }</p>`;
const muted = ( text: string ) =>
    `<p style="margin:0;font-size:13px;color:#6b7280;">${ text }</p>`;

const greeting = ( name?: string | null ) =>
    p( `Hi ${ escapeHtml( name ?? '' ) || 'there' },` );

const callout = ( html: string, bg: string, border: string, color: string ) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0;">
    <tr>
      <td style="background:${ bg };border-left:4px solid ${ border };border-radius:4px;padding:14px 16px;font-size:14px;color:${ color };">
        ${ html }
      </td>
    </tr>
  </table>`;

const statCard = ( label: string, value: string, color = '#111827' ) => `
  <td align="center" style="padding:14px 8px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
    <div style="font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">${ escapeHtml( label ) }</div>
    <div style="font-size:20px;font-weight:700;color:${ color };margin-top:4px;">${ escapeHtml( value ) }</div>
  </td>`;

const progressBar = ( percent: number, color: string ) =>
{
    const width = Math.max( 0, Math.min( 100, Math.round( percent ) ) );
    return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
         style="margin:12px 0 4px;background:#e5e7eb;border-radius:999px;overflow:hidden;">
    <tr>
      <td width="${ width }%" style="background:${ color };height:12px;line-height:12px;font-size:0;">&nbsp;</td>
      <td style="height:12px;line-height:12px;font-size:0;">&nbsp;</td>
    </tr>
  </table>`;
};

// ---------- Account templates ----------

const welcomeTemplate = ( name?: string ) =>
    layout(
        `Welcome to ${ APP_NAME }`,
        `Your account is ready. Let's take control of your money!`,
        `${ h1( `Welcome, ${ escapeHtml( name ?? '' ) || 'there' }! 🎉` ) }
     ${ p( `Thanks for joining <strong>${ APP_NAME }</strong>. Your account is ready, so you can start understanding your money right away.` ) }
     ${ p( `Here's how to get started:` ) }
     <ul style="margin:0 0 16px;padding-left:20px;">
       <li style="margin-bottom:8px;">Connect your accounts or add your first transaction</li>
       <li style="margin-bottom:8px;">Set monthly budgets for the categories that matter</li>
       <li style="margin-bottom:8px;">Create a savings goal and track your progress</li>
       <li style="margin-bottom:8px;">Ask our AI assistant for personalised insights</li>
     </ul>
     ${ button( APP_URL, 'Open My Dashboard' ) }
     ${ muted( `Questions? Just reply to this email. We're happy to help.` ) }`,
    );

const verifyEmailTemplate = (
    otp: string,
    name?: string,
    expiresInMinutes = 10,
) =>
    layout(
        'Verify your email',
        `Your verification code is ${ otp }`,
        `${ h1( 'Verify your email address' ) }
     ${ greeting( name ) }
     ${ p( `Use the code below to verify your email and finish setting up your ${ APP_NAME } account. It expires in <strong>${ expiresInMinutes } minutes</strong>.` ) }
     ${ otpBox( otp ) }
     ${ muted( `Never share this code with anyone, including ${ APP_NAME } staff. If you didn't create an account, you can safely ignore this email.` ) }`,
    );

const resetPasswordTemplate = (
    otp: string,
    name?: string,
    expiresInMinutes = 10,
) =>
    layout(
        'Reset your password',
        `Your password reset code is ${ otp }`,
        `${ h1( 'Reset your password' ) }
     ${ greeting( name ) }
     ${ p( `We received a request to reset your ${ APP_NAME } password. Enter the code below in the app to choose a new password. It expires in <strong>${ expiresInMinutes } minutes</strong>.` ) }
     ${ otpBox( otp ) }
     ${ muted( `Never share this code with anyone, including ${ APP_NAME } staff.` ) }
     <p style="margin:24px 0 0;font-size:13px;color:#6b7280;">If you didn't request this, you can safely ignore this email. Your password won't change.</p>`,
    );

const passwordChangedTemplate = ( name?: string ) =>
    layout(
        'Your password was changed',
        `Your password was just changed`,
        `${ h1( 'Password changed successfully' ) }
     ${ greeting( name ) }
     ${ p( `This is a confirmation that the password for your ${ APP_NAME } account was just changed.` ) }
     ${ callout(
            `<strong>Didn't do this?</strong> Contact us immediately at
             <a href="mailto:${ SUPPORT_EMAIL }" style="color:#991b1b;">${ SUPPORT_EMAIL }</a>
             so we can secure your account and your financial data.`,
            '#fef2f2', '#ef4444', '#991b1b',
        ) }`,
    );

const newLoginTemplate = (
    info: { device: string; location?: string; timeLabel: string },
    link: string,
    name?: string,
) =>
    layout(
        'New sign-in to your account',
        `New sign-in from ${ info.device }`,
        `${ h1( '🔐 New sign-in detected' ) }
     ${ greeting( name ) }
     ${ p( `We noticed a new sign-in to your ${ APP_NAME } account:` ) }
     ${ callout(
            `<strong>Device:</strong> ${ escapeHtml( info.device ) }<br />
             ${ info.location ? `<strong>Location:</strong> ${ escapeHtml( info.location ) }<br />` : '' }
             <strong>Time:</strong> ${ escapeHtml( info.timeLabel ) }`,
            '#f0fdfa', BRAND_COLOR, '#134e4a',
        ) }
     ${ p( `If this was you, no action is needed. If not, secure your account right away.` ) }
     ${ button( link, 'Secure My Account', DANGER_COLOR ) }`,
    );

// ---------- Finance-specific templates ----------

export interface BudgetStatus
{
    category: string;
    spent: number;
    limit: number;
    currency?: string;
    periodLabel?: string; // e.g. "December"
}

const budgetAlertTemplate = (
    budget: BudgetStatus,
    link: string,
    name?: string,
) =>
{
    const percent = budget.limit > 0 ? ( budget.spent / budget.limit ) * 100 : 0;
    const over = percent >= 100;
    const color = over ? DANGER_COLOR : WARNING_COLOR;
    const remaining = budget.limit - budget.spent;
    const cur = budget.currency;
    return layout(
        over ? 'Budget exceeded' : 'Budget alert',
        `${ budget.category }: ${ Math.round( percent ) }% of your budget used`,
        `${ h1( over ? '🚨 Budget exceeded' : '⚠️ Budget alert' ) }
     ${ greeting( name ) }
     ${ p( `You've used <strong style="color:${ color };">${ Math.round( percent ) }%</strong> of your
            <strong>${ escapeHtml( budget.category ) }</strong> budget${ budget.periodLabel ? ` for ${ escapeHtml( budget.periodLabel ) }` : '' }.` ) }
     ${ progressBar( percent, color ) }
     ${ muted( `${ formatMoney( budget.spent, cur ) } spent of ${ formatMoney( budget.limit, cur ) }
                ${ over
                ? `&middot; <strong style="color:${ DANGER_COLOR };">${ formatMoney( Math.abs( remaining ), cur ) } over</strong>`
                : `&middot; ${ formatMoney( remaining, cur ) } left` }` ) }
     ${ button( link, 'Review Budget' ) }`,
    );
};

export interface BillSummary
{
    name: string;
    amount: number;
    currency?: string;
    dueLabel: string; // e.g. "Tomorrow, Dec 8"
}

const billReminderTemplate = (
    bill: BillSummary,
    link: string,
    name?: string,
) =>
    layout(
        'Upcoming bill reminder',
        `${ bill.name } (${ formatMoney( bill.amount, bill.currency ) }) is due ${ bill.dueLabel }`,
        `${ h1( '🧾 Upcoming bill' ) }
     ${ greeting( name ) }
     ${ p( `Just a heads-up, a payment is coming up:` ) }
     ${ callout(
            `<strong style="font-size:16px;">${ escapeHtml( bill.name ) }</strong><br />
             <span style="font-size:22px;font-weight:700;">${ formatMoney( bill.amount, bill.currency ) }</span><br />
             Due: ${ escapeHtml( bill.dueLabel ) }`,
            '#fffbeb', WARNING_COLOR, '#92400e',
        ) }
     ${ button( link, 'View Bill' ) }
     ${ muted( `Pay on time to avoid late fees and protect your credit score.` ) }`,
    );

export interface TransactionSummary
{
    merchant: string;
    amount: number;
    currency?: string;
    accountLabel?: string; // e.g. "Checking ••4417"
    dateLabel: string;
}

const largeTransactionTemplate = (
    txn: TransactionSummary,
    link: string,
    name?: string,
) =>
    layout(
        'Large transaction alert',
        `${ formatMoney( txn.amount, txn.currency ) } at ${ txn.merchant }`,
        `${ h1( '💳 Large transaction alert' ) }
     ${ greeting( name ) }
     ${ p( `We spotted a transaction above your alert threshold:` ) }
     ${ callout(
            `<strong>${ escapeHtml( txn.merchant ) }</strong><br />
             <span style="font-size:22px;font-weight:700;">${ formatMoney( txn.amount, txn.currency ) }</span><br />
             ${ txn.accountLabel ? `${ escapeHtml( txn.accountLabel ) } &middot; ` : '' }${ escapeHtml( txn.dateLabel ) }`,
            '#f0fdfa', BRAND_COLOR, '#134e4a',
        ) }
     ${ button( link, 'Review Transaction' ) }
     ${ muted( `Don't recognise this? Contact us at <a href="mailto:${ SUPPORT_EMAIL }" style="color:${ BRAND_COLOR };">${ SUPPORT_EMAIL }</a> and contact your bank.` ) }`,
    );

export interface PeriodSummary
{
    periodLabel: string; // e.g. "Dec 1 – Dec 7"
    income: number;
    expenses: number;
    currency?: string;
    topCategories: { name: string; amount: number }[];
}

const categoryRow = ( c: { name: string; amount: number }, currency?: string ) => `
  <tr>
    <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:15px;color:#111827;">
      ${ escapeHtml( c.name ) }
    </td>
    <td align="right" style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:15px;font-weight:600;color:#111827;">
      ${ formatMoney( c.amount, currency ) }
    </td>
  </tr>`;

const spendingSummaryTemplate = (
    summary: PeriodSummary,
    link: string,
    name?: string,
) =>
{
    const net = summary.income - summary.expenses;
    const cur = summary.currency;
    return layout(
        `Your spending summary: ${ summary.periodLabel }`,
        `You spent ${ formatMoney( summary.expenses, cur ) } and saved ${ formatMoney( net, cur ) }`,
        `${ h1( '📊 Your money at a glance' ) }
     ${ greeting( name ) }
     ${ p( `Here's your summary for <strong>${ escapeHtml( summary.periodLabel ) }</strong>:` ) }
     <table role="presentation" width="100%" cellspacing="8" cellpadding="0" border="0" style="margin:12px -8px;">
       <tr>
         ${ statCard( 'Income', formatMoney( summary.income, cur ), SUCCESS_COLOR ) }
         ${ statCard( 'Spent', formatMoney( summary.expenses, cur ), DANGER_COLOR ) }
         ${ statCard( 'Net', formatMoney( net, cur ), net >= 0 ? SUCCESS_COLOR : DANGER_COLOR ) }
       </tr>
     </table>
     ${ summary.topCategories.length
            ? `${ p( `<strong>Top spending categories</strong>` ) }
     <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
            style="margin:0 0 20px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
       ${ summary.topCategories.map( c => categoryRow( c, cur ) ).join( '' ) }
     </table>`
            : '' }
     ${ button( link, 'View Full Report' ) }`,
    );
};

const aiInsightsTemplate = (
    insights: string[],
    link: string,
    name?: string,
) =>
    layout(
        'Your AI financial insights',
        `${ insights.length } new insight${ insights.length === 1 ? '' : 's' } about your spending`,
        `${ h1( '🤖 Your AI insights' ) }
     ${ greeting( name ) }
     ${ p( `Our AI analysed your recent activity and found ${ insights.length === 1 ? 'something' : 'a few things' } worth a look:` ) }
     ${ insights.map( i => callout( escapeHtml( i ), '#f0fdfa', BRAND_COLOR, '#134e4a' ) ).join( '' ) }
     ${ button( link, 'Explore Insights' ) }
     ${ muted( `AI-generated insights are for information only and are not financial advice.` ) }`,
    );

export interface GoalSummary
{
    name: string;
    targetAmount: number;
    currency?: string;
}

const goalAchievedTemplate = (
    goal: GoalSummary,
    link: string,
    name?: string,
) =>
    layout(
        'Goal achieved!',
        `You reached your "${ goal.name }" goal`,
        `${ h1( '🏆 Goal achieved!' ) }
     ${ greeting( name ) }
     ${ p( `Congratulations! You've reached your savings goal
            <strong>${ escapeHtml( goal.name ) }</strong> of
            <strong>${ formatMoney( goal.targetAmount, goal.currency ) }</strong>.` ) }
     ${ progressBar( 100, SUCCESS_COLOR ) }
     ${ p( `Ready for the next milestone? Set a new goal and keep the momentum going.` ) }
     ${ button( link, 'Set a New Goal', SUCCESS_COLOR ) }`,
    );

const sharedAccessInviteTemplate = (
    inviterName: string,
    workspaceName: string,
    link: string,
) =>
    layout(
        `${ inviterName } invited you to a shared budget`,
        `Join "${ workspaceName }" on ${ APP_NAME }`,
        `${ h1( 'You\'ve been invited!' ) }
     ${ p( `<strong>${ escapeHtml( inviterName ) }</strong> invited you to manage
            <strong>${ escapeHtml( workspaceName ) }</strong> together on ${ APP_NAME }.` ) }
     ${ button( link, 'Accept Invitation' ) }
     ${ muted( `If you don't know ${ escapeHtml( inviterName ) }, you can safely ignore this email.` ) }`,
    );

export
{
    welcomeTemplate,
    verifyEmailTemplate,
    resetPasswordTemplate,
    passwordChangedTemplate,
    newLoginTemplate,
    budgetAlertTemplate,
    billReminderTemplate,
    largeTransactionTemplate,
    spendingSummaryTemplate,
    aiInsightsTemplate,
    goalAchievedTemplate,
    sharedAccessInviteTemplate,
};