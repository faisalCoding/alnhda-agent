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
};

export function toolLabel(name: string): string {
    const bare = name.replace(/^mcp_tools_/, '');

    return LABELS[bare] ?? bare;
}
