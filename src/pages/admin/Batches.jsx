import { useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EmptyState, ErrorBox, Field, PageHeader, PageLoader } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';

export default function Batches() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi('getBatches');
  const [rename, setRename] = useState(null);
  const save = async () => {
    try { const r = await api('renameBatch', rename); toast(`Updated ${r.updatedRows} record(s)`, 'success'); setRename(null); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <PageHeader title="Batches" subtitle="Batches group participants. Set a participant's batch on the Participants page; assign assessments to a whole batch from Assessments." />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <PageLoader /> : data.length === 0 ? <EmptyState title="No batches yet" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((b) => (
            <div key={b.Batch} className="card p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Batch</div>
              <div className="mt-1 text-lg font-bold text-navy-900">{b.Batch}</div>
              <div className="mt-1 text-sm text-slate-500">{b.Participants} participant(s)</div>
              {b.Batch !== '(no batch)' && (
                <div className="mt-4 flex gap-2">
                  <Link className="btn-outline flex-1 py-2" to={`/admin/participants`}>Participants</Link>
                  <button className="btn-outline flex-1 py-2" onClick={() => setRename({ from: b.Batch, to: b.Batch })}>Rename / merge</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!rename} title="Rename or merge batch" onClose={() => setRename(null)} size="sm"
        footer={<><button className="btn-outline" onClick={() => setRename(null)}>Cancel</button><button className="btn-primary" onClick={save}>Apply</button></>}>
        {rename && <Field label={`New name for "${rename.from}"`} hint="Using an existing batch name merges the two. Batch assignments are updated too."><input className="input" value={rename.to} onChange={(e) => setRename({ ...rename, to: e.target.value })} /></Field>}
      </Modal>
    </div>
  );
}
