import NewOrgForm from './NewOrgForm';
import { getT } from '@/lib/i18n/server';
import { creatableSectors } from '@/lib/org-types';

export default async function NewOrganizationPage() {
  const { t } = await getT();
  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>{t('aorg.new.title')}</h1>
          <p>{t('aorg.new.sub')}</p>
        </div>
      </div>

      {/* القطاعات المجمّدة لا تُعرض؛ الداخلية فقط عند تفعيل MASRA_INTERNAL_SECTORS=1 */}
      <NewOrgForm creatableIds={creatableSectors().map((s) => s.id)} />
    </div>
  );
}
