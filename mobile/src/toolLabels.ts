import type { PendingApproval } from '@laravel/converse-react';

/**
 * Arabic names for the site's tools, as the agent sees them.
 */
const LABELS: Record<string, string> = {
  site_overview: 'نظرة عامة على الموقع',
  traffic_summary: 'قراءة الزيارات',
  list_articles: 'قراءة المقالات',
  get_article: 'قراءة مقال',
  create_article: 'نشر مقال جديد',
  update_article: 'تعديل مقال',
  list_faq_entries: 'قراءة الأسئلة الشائعة',
  create_faq_entry: 'إضافة سؤال شائع',
  update_faq_entry: 'تعديل سؤال شائع',
  list_contact_requests: 'قراءة طلبات التواصل',
  list_seo_pages: 'قراءة صفحات SEO',
  update_seo_page: 'تعديل عنوان ووصف صفحة',
  list_site_data: 'استعراض بيانات الموقع',
  find_site_records: 'البحث في البيانات',
  get_site_record: 'قراءة سجل',
  update_site_record: 'تعديل بيانات',
  create_site_record: 'إضافة بيانات',
  delete_site_record: 'حذف',
  restore_site_record: 'استرجاع محذوف',
  list_deleted_site_records: 'قراءة المحذوفات',
};

/**
 * Arabic names for the kinds of site data.
 */
export const DATA_LABELS: Record<string, string> = {
  projects: 'المشاريع',
  units: 'الوحدات',
  advertising_licences: 'رخص الإعلان',
  project_images: 'صور المشاريع',
  unit_images: 'صور الوحدات',
  collection_pages: 'صفحات التجميع',
  collection_page_items: 'عناصر صفحات التجميع',
  seo_meta: 'بيانات SEO',
  site_settings: 'إعدادات الموقع',
  market_units: 'وحدات السوق',
  market_deeds: 'صفقات السوق',
  market_price_stats: 'أسعار السوق',
  market_type_stats: 'أنواع السوق',
  market_quarters: 'أرباع السوق',
  leads: 'العملاء المحتملون',
  employees: 'الموظفون',
  weekly_task_lists: 'قوائم المهام',
  weekly_task_items: 'المهام الأسبوعية',
  weekly_task_categories: 'تصنيفات المهام',
  weekly_task_templates: 'قوالب المهام',
  task_templates: 'قوالب مهام الحسابات',
  marketing_methods: 'طرق التسويق',
  marketing_checklists: 'قوائم التسويق',
  marketing_checklist_items: 'بنود التسويق',
  accounts: 'الحسابات',
  account_categories: 'تصنيفات الحسابات',
  account_tasks: 'مهام الحسابات',
  subscriptions: 'الاشتراكات',
  useful_links: 'روابط مفيدة',
  backlinks: 'الروابط الخلفية',
  articles: 'المقالات',
  faq_entries: 'الأسئلة الشائعة',
};

function bareName(name: string): string {
  return name.replace(/^mcp_tools_/, '');
}

export function toolLabel(name: string, args?: Record<string, unknown>): string {
  const label = LABELS[bareName(name)] ?? bareName(name);
  const data = typeof args?.data === 'string' ? DATA_LABELS[args.data] ?? args.data : null;

  return data ? `${label}: ${data}` : label;
}

/**
 * What an approval would change, as label/value rows a person can check.
 */
export function describeApproval(approval: PendingApproval): { title: string; rows: Array<[string, string]>; deletes: boolean } {
  const args = { ...approval.arguments };
  const rows: Array<[string, string]> = [];
  const payload = (args.changes ?? args.values) as unknown;

  delete args.changes;
  delete args.values;
  delete args.data;

  for (const [key, value] of Object.entries(args)) {
    rows.push([key, stringify(value)]);
  }

  if (typeof payload === 'string') {
    try {
      const parsed = JSON.parse(payload) as Record<string, unknown>;

      for (const [key, value] of Object.entries(parsed)) {
        rows.push([key, stringify(value)]);
      }
    } catch {
      rows.push(['القيم', payload]);
    }
  }

  return { title: toolLabel(approval.tool, approval.arguments), rows, deletes: bareName(approval.tool) === 'delete_site_record' };
}

function stringify(value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  return typeof value === 'string' ? value : JSON.stringify(value);
}

/**
 * The agent answers in light markdown; the app shows it as plain text.
 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\[(.+?)\]\((.+?)\)/g, '$1 ($2)');
}
