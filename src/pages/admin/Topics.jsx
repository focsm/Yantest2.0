import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EmptyState, ErrorBox, Field, PageHeader, PageLoader, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';

export default function Topics() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const domainId = params.get('domain') || 'DOM-SD';
  const { data: domains } = useApi('getDomains');
  const { data, error, loading, reload } = useApi('getTopics', { Domain_ID: domainId }, [domainId]);
  const [editing, setEditing] = useState(null);
  const save = async () => {
    try { await api(editing.Topic_ID ? 'updateTopic' : 'addTopic', { ...editing, Domain_ID: domainId }, { retries: 0 }); toast('Topic saved', 'success'); setEditing(null); reload(); }
    catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (t) => {
    if (!window.confirm(`Delete topic "${t.Topic_Name}"?`)) return;
    try { await api('deleteTopic', { Topic_ID: t.Topic_ID }); toast('Topic deleted', 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <PageHeader title="Topics" subtitle="Topics organise questions inside each domain and drive topic-wise reports."
        actions={<button className="btn-primary" onClick={() => setEditing({ Topic_Name: '', Description: '', Status: 'Active' })}><Icon name="plus" className="h-4 w-4" />Add topic</button>} />
      <div className="mb-4 max-w-sm">
        <select className="input" value={domainId} onChange={(e) => setParams({ domain: e.target.value })}>
          {domains?.map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <PageLoader /> : data.length === 0 ? <EmptyState title="No topics in this domain" /> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Topic</th><th>Description</th><th>Status</th><th /></tr></thead>
          <tbody>{data.map((t) => (
            <tr key={t.Topic_ID}>
              <td><div className="font-semibold text-navy-900">{t.Topic_Name}</div><div className="font-mono text-[11px] text-slate-400">{t.Topic_ID}</div></td>
              <td className="max-w-md text-slate-500">{t.Description || '—'}</td>
              <td><StatusBadge value={t.Status} /></td>
              <td className="whitespace-nowrap text-right">
                <button className="btn-ghost p-2" onClick={() => setEditing({ ...t })} aria-label="Edit"><Icon name="edit" className="h-4 w-4" /></button>
                <button className="btn-ghost p-2 text-rose-600" onClick={() => remove(t)} aria-label="Delete"><Icon name="trash" className="h-4 w-4" /></button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Modal open={!!editing} title={editing?.Topic_ID ? 'Edit topic' : 'Add topic'} onClose={() => setEditing(null)} size="sm"
        footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
        {editing && <div className="space-y-4">
          <Field label="Topic name"><input className="input" value={editing.Topic_Name} onChange={(e) => setEditing({ ...editing, Topic_Name: e.target.value })} /></Field>
          <Field label="Description"><textarea className="input" value={editing.Description} onChange={(e) => setEditing({ ...editing, Description: e.target.value })} /></Field>
          <Field label="Status"><select className="input" value={editing.Status} onChange={(e) => setEditing({ ...editing, Status: e.target.value })}><option>Active</option><option>Inactive</option></select></Field>
        </div>}
      </Modal>
    </div>
  );
}
