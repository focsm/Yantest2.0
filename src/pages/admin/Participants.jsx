import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EmptyState, ErrorBox, Field, PageHeader, PageLoader, Pagination, SearchInput, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/format.js';

const EMPTY = { Full_Name: '', Email: '', Mobile: '', Course: '', Batch: '', Assigned_Domain: '', Role: 'Participant', Account_Status: 'Active' };

export default function Participants() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', Batch: '', Assigned_Domain: '', Account_Status: '', page: 1 });
  const { data, error, loading, reload } = useApi('getParticipants', { ...filters, pageSize: 20 }, [JSON.stringify(filters)]);
  const { data: domains } = useApi('getDomains');
  const { data: batches } = useApi('getBatches');
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const domainName = (id) => domains?.find((d) => d.Domain_ID === id)?.Domain_Name || id || '—';
  const setF = (k) => (v) => setFilters({ ...filters, [k]: v, page: 1 });

  const save = async () => {
    setBusy(true);
    try {
      await api(editing.User_ID ? 'updateParticipant' : 'createParticipant', editing, { retries: 0 });
      toast(editing.User_ID ? 'Participant updated' : 'Participant created. They can now sign in with Google using this email.', 'success');
      setEditing(null);
      reload();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.Full_Name}? Participants with attempts are deactivated instead.`)) return;
    try { const r = await api('deleteParticipant', { User_ID: u.User_ID }); toast(`Participant ${r.mode}`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const view = async (u) => { try { setDetail(await api('getParticipant', { User_ID: u.User_ID })); } catch (e) { toast(e.message, 'error'); } };

  return (
    <div>
      <PageHeader title="Participants" subtitle="Manage participant accounts. Participants sign in with the Google account matching their email."
        actions={<button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><Icon name="plus" className="h-4 w-4" />Add participant</button>} />
      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <SearchInput value={filters.search} onChange={setF('search')} placeholder="Search name, email, mobile…" />
        <select className="input" value={filters.Batch} onChange={(e) => setF('Batch')(e.target.value)}>
          <option value="">All batches</option>{batches?.filter((b) => b.Batch !== '(no batch)').map((b) => <option key={b.Batch}>{b.Batch}</option>)}
        </select>
        <select className="input" value={filters.Assigned_Domain} onChange={(e) => setF('Assigned_Domain')(e.target.value)}>
          <option value="">All domains</option>{domains?.filter((d) => d.Domain_ID !== 'APTITUDE').map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}
        </select>
        <select className="input" value={filters.Account_Status} onChange={(e) => setF('Account_Status')(e.target.value)}>
          <option value="">Any status</option>{['Active', 'Pending', 'Suspended', 'Inactive'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <PageLoader /> : data?.items.length === 0 ? <EmptyState title="No participants found" text="Adjust filters or add a participant." /> : data && (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Batch</th><th>Domain</th><th>Status</th><th>Last login</th><th /></tr></thead>
            <tbody>{data.items.map((u) => (
              <tr key={u.User_ID}>
                <td><div className="font-semibold text-navy-900">{u.Full_Name || '—'}</div><div className="text-xs text-slate-500">{u.Course}</div></td>
                <td><div>{u.Email}</div><div className="text-xs text-slate-500">{u.Mobile}</div></td>
                <td>{u.Batch || '—'}</td>
                <td>{domainName(u.Assigned_Domain)}</td>
                <td><StatusBadge value={u.Account_Status} />{!u.Google_Linked && <div className="mt-1 text-[11px] text-slate-400">Not signed in yet</div>}</td>
                <td className="whitespace-nowrap text-xs">{formatDateTime(u.Last_Login)}</td>
                <td className="whitespace-nowrap text-right">
                  <button className="btn-ghost p-2" onClick={() => view(u)} aria-label="View"><Icon name="eye" className="h-4 w-4" /></button>
                  <button className="btn-ghost p-2" onClick={() => setEditing({ ...u })} aria-label="Edit"><Icon name="edit" className="h-4 w-4" /></button>
                  <button className="btn-ghost p-2 text-rose-600" onClick={() => remove(u)} aria-label="Delete"><Icon name="trash" className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pagination {...data} onPage={(p) => setFilters({ ...filters, page: p })} />
        </>
      )}

      <Modal open={!!editing} title={editing?.User_ID ? 'Edit participant' : 'Add participant'} onClose={() => setEditing(null)}
        footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>Save</button></>}>
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input className="input" value={editing.Full_Name} onChange={(e) => setEditing({ ...editing, Full_Name: e.target.value })} /></Field>
            <Field label="Google email" hint="Must match the Google account they sign in with"><input className="input" type="email" value={editing.Email} onChange={(e) => setEditing({ ...editing, Email: e.target.value })} /></Field>
            <Field label="Mobile"><input className="input" value={editing.Mobile} onChange={(e) => setEditing({ ...editing, Mobile: e.target.value })} /></Field>
            <Field label="Course"><input className="input" value={editing.Course} onChange={(e) => setEditing({ ...editing, Course: e.target.value })} /></Field>
            <Field label="Batch"><input className="input" list="batch-list" value={editing.Batch} onChange={(e) => setEditing({ ...editing, Batch: e.target.value })} />
              <datalist id="batch-list">{batches?.map((b) => <option key={b.Batch} value={b.Batch} />)}</datalist></Field>
            <Field label="Technical domain"><select className="input" value={editing.Assigned_Domain} onChange={(e) => setEditing({ ...editing, Assigned_Domain: e.target.value })}>
              <option value="">—</option>{domains?.filter((d) => d.Domain_ID !== 'APTITUDE').map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}</select></Field>
            <Field label="Role"><select className="input" value={editing.Role} onChange={(e) => setEditing({ ...editing, Role: e.target.value })}><option>Participant</option><option>Admin</option></select></Field>
            <Field label="Account status"><select className="input" value={editing.Account_Status} onChange={(e) => setEditing({ ...editing, Account_Status: e.target.value })}>{['Active', 'Pending', 'Suspended', 'Inactive'].map((s) => <option key={s}>{s}</option>)}</select></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!detail} title={detail?.user.Full_Name || 'Participant'} onClose={() => setDetail(null)} size="lg">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-3">
              {['User_ID', 'Email', 'Mobile', 'Course', 'Batch', 'Account_Status', 'Created_At', 'Last_Login'].map((k) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">{k.replace(/_/g, ' ')}</div><div className="mt-0.5 break-all font-medium text-navy-900">{/_At|Login/.test(k) ? formatDateTime(detail.user[k]) : detail.user[k] || '—'}</div></div>
              ))}
            </div>
            <h3 className="font-bold text-navy-900">Attempts</h3>
            {detail.attempts.length === 0 ? <p className="text-slate-500">No attempts yet.</p> : (
              <div className="table-wrap"><table className="table"><thead><tr><th>Attempt</th><th>Assessment</th><th>Started</th><th>Submitted</th><th>Status</th></tr></thead>
                <tbody>{detail.attempts.map((a) => <tr key={a.Attempt_ID}><td className="font-mono text-xs">{a.Attempt_ID}</td><td>{a.Assessment_ID}</td><td>{formatDateTime(a.Start_Time)}</td><td>{formatDateTime(a.Submission_Time)}</td><td><StatusBadge value={a.Attempt_Status} /></td></tr>)}</tbody></table></div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
