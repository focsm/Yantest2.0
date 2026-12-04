import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { ErrorBox, Field, PageHeader, PageLoader, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';

export default function Domains() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi('getDomains');
  const [editing, setEditing] = useState(null);
  const save = async () => {
    try {
      await api(editing.Domain_ID ? 'updateDomain' : 'addDomain', editing, { retries: 0 });
      toast('Domain saved', 'success'); setEditing(null); reload();
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (d) => {
    if (!window.confirm(`Delete domain "${d.Domain_Name}" and its topics?`)) return;
    try { await api('deleteDomain', { Domain_ID: d.Domain_ID }); toast('Domain deleted', 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <PageHeader title="Domains" subtitle="Technical domains for Section B. Aptitude & Reasoning powers Section A."
        actions={<button className="btn-primary" onClick={() => setEditing({ Domain_Name: '', Domain_Description: '', Status: 'Active' })}><Icon name="plus" className="h-4 w-4" />Add domain</button>} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <PageLoader /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((d) => (
            <div key={d.Domain_ID} className={`card flex flex-col p-5 ${d.Domain_ID === 'APTITUDE' ? 'ring-2 ring-sky-200' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{d.Domain_ID === 'APTITUDE' ? 'Section A' : 'Section B'} · {d.Domain_ID}</div>
                  <h3 className="mt-0.5 font-bold text-navy-900">{d.Domain_Name}</h3>
                </div>
                <StatusBadge value={d.Status} />
              </div>
              <p className="mt-2 flex-1 text-sm text-slate-500">{d.Domain_Description}</p>
              <div className="mt-4 flex items-center justify-between">
                <Link to={`/admin/questions?domain=${d.Domain_ID}`} className="text-sm font-semibold text-brand-600">{d.Question_Count} questions →</Link>
                <div>
                  <Link to={`/admin/topics?domain=${d.Domain_ID}`} className="btn-ghost p-2" aria-label="Topics"><Icon name="tag" className="h-4 w-4" /></Link>
                  <button className="btn-ghost p-2" onClick={() => setEditing({ ...d })} aria-label="Edit"><Icon name="edit" className="h-4 w-4" /></button>
                  {d.Domain_ID !== 'APTITUDE' && <button className="btn-ghost p-2 text-rose-600" onClick={() => remove(d)} aria-label="Delete"><Icon name="trash" className="h-4 w-4" /></button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!editing} title={editing?.Domain_ID ? 'Edit domain' : 'Add domain'} onClose={() => setEditing(null)}
        footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
        {editing && <div className="space-y-4">
          <Field label="Domain name"><input className="input" value={editing.Domain_Name} onChange={(e) => setEditing({ ...editing, Domain_Name: e.target.value })} /></Field>
          <Field label="Description"><textarea className="input min-h-[96px]" value={editing.Domain_Description} onChange={(e) => setEditing({ ...editing, Domain_Description: e.target.value })} /></Field>
          <Field label="Status"><select className="input" value={editing.Status} onChange={(e) => setEditing({ ...editing, Status: e.target.value })}><option>Active</option><option>Inactive</option></select></Field>
        </div>}
      </Modal>
    </div>
  );
}
