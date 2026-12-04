import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { ErrorBox, Field, PageHeader, PageLoader, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';
import { formatDateTime, fromLocalInput, parseJson, toLocalInput } from '../../utils/format.js';

const NEW = { Assessment_Name: '', Description: '', Section_A_Question_Count: 25, Section_B_Question_Count: 25, Total_Duration: 90,
  mix: { Easy: 30, Intermediate: 50, Advanced: 20 }, Randomize_Questions: true, Randomize_Options: true, Start_Date: '', End_Date: '', Status: 'Draft', Max_Attempts: 1 };

export default function Assessments() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi('getAssessments');
  const { data: domains } = useApi('getDomains');
  const { data: batches } = useApi('getBatches');
  const [editing, setEditing] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [assignments, setAssignments] = useState(null);

  const openEdit = (a) => setEditing(a ? { ...a, mix: parseJson(a.Difficulty_Configuration, NEW.mix), Randomize_Questions: String(a.Randomize_Questions).toUpperCase() === 'TRUE', Randomize_Options: String(a.Randomize_Options).toUpperCase() === 'TRUE' } : { ...NEW });
  const save = async () => {
    const { mix, ...rest } = editing;
    const payload = { ...rest, Difficulty_Configuration: mix, Start_Date: rest.Start_Date || '', End_Date: rest.End_Date || '' };
    ['Attempt_Count', 'Completed_Count', 'Created_At', 'Updated_At'].forEach((k) => delete payload[k]);
    try { await api(editing.Assessment_ID ? 'updateAssessment' : 'createAssessment', payload, { retries: 0 }); toast('Assessment saved', 'success'); setEditing(null); reload(); }
    catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.Assessment_Name}"? Assessments with attempts are closed instead.`)) return;
    try { const r = await api('deleteAssessment', { Assessment_ID: a.Assessment_ID }); toast(`Assessment ${r.mode}`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const openAssign = async (a) => {
    setAssigning({ Assessment_ID: a.Assessment_ID, name: a.Assessment_Name, mode: 'batch', Batch_ID: '', emails: '', Assigned_Domain: '', Availability_Start: '', Availability_End: '' });
    try { setAssignments((await api('getAssignments', { Assessment_ID: a.Assessment_ID })).items); } catch { setAssignments([]); }
  };
  const doAssign = async () => {
    const a = assigning;
    const payload = { Assessment_ID: a.Assessment_ID, Assigned_Domain: a.Assigned_Domain, Availability_Start: a.Availability_Start, Availability_End: a.Availability_End };
    try {
      if (a.mode === 'all') payload.Batch_ID = '*';
      else if (a.mode === 'batch') payload.Batch_ID = a.Batch_ID;
      else {
        const emails = a.emails.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
        const all = await api('getParticipants', { pageSize: 200, page: 1 });
        const ids = all.items.filter((u) => emails.includes(String(u.Email).toLowerCase())).map((u) => u.User_ID);
        const missing = emails.filter((e) => !all.items.some((u) => String(u.Email).toLowerCase() === e));
        if (missing.length) throw new Error('Not found: ' + missing.join(', ') + '. Add them on the Participants page first.');
        payload.Participant_IDs = ids;
      }
      const r = await api('assignAssessment', payload, { retries: 0 });
      toast(`Created ${r.created} assignment(s)`, 'success');
      setAssignments((await api('getAssignments', { Assessment_ID: a.Assessment_ID })).items);
    } catch (e) { toast(e.message, 'error'); }
  };
  const toggleAssignment = async (g) => {
    try { await api('updateAssignment', { Assignment_ID: g.Assignment_ID, Status: g.Status === 'Active' ? 'Inactive' : 'Active' }); setAssignments((await api('getAssignments', { Assessment_ID: g.Assessment_ID })).items); }
    catch (e) { toast(e.message, 'error'); }
  };
  const mixTotal = editing ? Object.values(editing.mix).reduce((s, n) => s + Number(n || 0), 0) : 0;

  return (
    <div>
      <PageHeader title="Assessments" subtitle="Create assessments, configure timers and difficulty, and assign them individually, by batch, or to everyone."
        actions={<button className="btn-primary" onClick={() => openEdit(null)}><Icon name="plus" className="h-4 w-4" />New assessment</button>} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <PageLoader /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((a) => {
            const mix = parseJson(a.Difficulty_Configuration, {});
            return (
              <div key={a.Assessment_ID} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3"><h3 className="font-bold text-navy-900">{a.Assessment_Name}</h3><StatusBadge value={a.Status} /></div>
                <p className="mt-1 text-sm text-slate-500">{a.Description}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <Mini label="Section A" value={a.Section_A_Question_Count} /><Mini label="Section B" value={a.Section_B_Question_Count} />
                  <Mini label="Duration" value={`${a.Total_Duration}m`} /><Mini label="Attempts" value={`${a.Completed_Count}/${a.Attempt_Count}`} />
                </div>
                <div className="mt-3 text-xs text-slate-500">Mix: Easy {mix.Easy}% · Intermediate {mix.Intermediate}% · Advanced {mix.Advanced}% · Max attempts {a.Max_Attempts || 1} · Window {a.Start_Date ? formatDateTime(a.Start_Date) : 'open'} → {a.End_Date ? formatDateTime(a.End_Date) : 'no end'}</div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-blue py-2" onClick={() => openAssign(a)}><Icon name="send" className="h-4 w-4" />Assign</button>
                  <button className="btn-outline py-2" onClick={() => openEdit(a)}><Icon name="edit" className="h-4 w-4" />Edit</button>
                  <button className="btn-ghost py-2 text-rose-600" onClick={() => remove(a)}><Icon name="trash" className="h-4 w-4" />Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} title={editing?.Assessment_ID ? 'Edit assessment' : 'New assessment'} onClose={() => setEditing(null)} size="lg"
        footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" disabled={mixTotal !== 100} onClick={save}>Save</button></>}>
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2"><input className="input" value={editing.Assessment_Name} onChange={(e) => setEditing({ ...editing, Assessment_Name: e.target.value })} /></Field>
            <Field label="Description" className="sm:col-span-2"><textarea className="input" value={editing.Description} onChange={(e) => setEditing({ ...editing, Description: e.target.value })} /></Field>
            <Field label="Section A questions (aptitude)"><input type="number" min="0" className="input" value={editing.Section_A_Question_Count} onChange={(e) => setEditing({ ...editing, Section_A_Question_Count: e.target.value })} /></Field>
            <Field label="Section B questions (technical)"><input type="number" min="0" className="input" value={editing.Section_B_Question_Count} onChange={(e) => setEditing({ ...editing, Section_B_Question_Count: e.target.value })} /></Field>
            <Field label="Duration (minutes)"><input type="number" min="5" className="input" value={editing.Total_Duration} onChange={(e) => setEditing({ ...editing, Total_Duration: e.target.value })} /></Field>
            <Field label="Max attempts per participant"><input type="number" min="1" className="input" value={editing.Max_Attempts} onChange={(e) => setEditing({ ...editing, Max_Attempts: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <span className="label">Difficulty mix (must total 100%) — now {mixTotal}%</span>
              <div className="grid grid-cols-3 gap-3">
                {['Easy', 'Intermediate', 'Advanced'].map((d) => (
                  <label key={d} className="text-xs text-slate-500">{d}<input type="number" min="0" max="100" className="input mt-1" value={editing.mix[d]} onChange={(e) => setEditing({ ...editing, mix: { ...editing.mix, [d]: Number(e.target.value) } })} /></label>
                ))}
              </div>
            </div>
            <Field label="Opens (optional)"><input type="datetime-local" className="input" value={toLocalInput(editing.Start_Date)} onChange={(e) => setEditing({ ...editing, Start_Date: fromLocalInput(e.target.value) })} /></Field>
            <Field label="Closes (optional)"><input type="datetime-local" className="input" value={toLocalInput(editing.End_Date)} onChange={(e) => setEditing({ ...editing, End_Date: fromLocalInput(e.target.value) })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-navy-900" checked={editing.Randomize_Questions} onChange={(e) => setEditing({ ...editing, Randomize_Questions: e.target.checked })} />Randomise question selection &amp; order</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-navy-900" checked={editing.Randomize_Options} onChange={(e) => setEditing({ ...editing, Randomize_Options: e.target.checked })} />Randomise answer options</label>
            <Field label="Status"><select className="input" value={editing.Status} onChange={(e) => setEditing({ ...editing, Status: e.target.value })}><option>Draft</option><option>Active</option><option>Closed</option></select></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!assigning} title={`Assign: ${assigning?.name || ''}`} onClose={() => { setAssigning(null); setAssignments(null); }} size="lg">
        {assigning && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {[['batch', 'A batch'], ['individual', 'Individual participants'], ['all', 'Everyone']].map(([k, l]) => (
                <button key={k} className={`btn py-2 ${assigning.mode === k ? 'bg-navy-900 text-white' : 'border border-slate-300'}`} onClick={() => setAssigning({ ...assigning, mode: k })}>{l}</button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {assigning.mode === 'batch' && <Field label="Batch"><input className="input" list="batches" value={assigning.Batch_ID} onChange={(e) => setAssigning({ ...assigning, Batch_ID: e.target.value })} /><datalist id="batches">{batches?.map((b) => <option key={b.Batch} value={b.Batch} />)}</datalist></Field>}
              {assigning.mode === 'individual' && <Field label="Participant emails" className="sm:col-span-2" hint="Separate with commas or new lines"><textarea className="input" value={assigning.emails} onChange={(e) => setAssigning({ ...assigning, emails: e.target.value })} /></Field>}
              <Field label="Technical domain override" hint="Leave empty to use each participant's own domain"><select className="input" value={assigning.Assigned_Domain} onChange={(e) => setAssigning({ ...assigning, Assigned_Domain: e.target.value })}><option value="">Participant's domain</option>{domains?.filter((d) => d.Domain_ID !== 'APTITUDE').map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}</select></Field>
              <Field label="Available from"><input type="datetime-local" className="input" value={toLocalInput(assigning.Availability_Start)} onChange={(e) => setAssigning({ ...assigning, Availability_Start: fromLocalInput(e.target.value) })} /></Field>
              <Field label="Available until"><input type="datetime-local" className="input" value={toLocalInput(assigning.Availability_End)} onChange={(e) => setAssigning({ ...assigning, Availability_End: fromLocalInput(e.target.value) })} /></Field>
            </div>
            <button className="btn-primary" onClick={doAssign}><Icon name="send" className="h-4 w-4" />Create assignment</button>
            <div>
              <h3 className="mb-2 font-bold text-navy-900">Current assignments</h3>
              {!assignments ? <PageLoader /> : assignments.length === 0 ? <p className="text-sm text-slate-500">None yet.</p> : (
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Target</th><th>Domain</th><th>Window</th><th>Status</th><th /></tr></thead>
                  <tbody>{assignments.map((g) => (
                    <tr key={g.Assignment_ID}>
                      <td>{g.Batch_ID === '*' ? 'Everyone' : g.Batch_ID ? `Batch ${g.Batch_ID}` : g.Participant_Name || g.Participant_ID}</td>
                      <td>{g.Assigned_Domain || 'Own domain'}</td>
                      <td className="text-xs">{g.Availability_Start ? formatDateTime(g.Availability_Start) : 'Any time'} → {g.Availability_End ? formatDateTime(g.Availability_End) : '—'}</td>
                      <td><StatusBadge value={g.Status} /></td>
                      <td><button className="btn-ghost py-1 text-xs" onClick={() => toggleAssignment(g)}>{g.Status === 'Active' ? 'Deactivate' : 'Activate'}</button></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Mini({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-2.5 text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">{label}</div><div className="font-bold text-navy-900">{value}</div></div>;
}
