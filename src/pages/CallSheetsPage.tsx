import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/layouts/AdminLayout';
import DataTable, { Column } from '@/components/DataTable';
import { StatCard, StatsGrid } from '@/components/StatCard';
import {
  CallAssignService,
  CallSheetRecord,
  CallLeadRecord,
} from '@/services/callAssign.service';
import {
  FileSpreadsheet,
  Upload,
  Plus,
  Split,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  Users,
  PhoneCall,
  Download,
} from 'lucide-react';

const SAMPLE_CSV = [
  'Name,Phone,Email,Location',
  'Aarav Patel,+14045550101,aarav.patel@example.com,Atlanta GA',
  'Priya Sharma,+12125550102,priya.sharma@example.com,New York NY',
  'Rohan Mehta,+16175550103,rohan.mehta@example.com,Boston MA',
  'Ananya Reddy,+17045550104,ananya.reddy@example.com,Charlotte NC',
  'Vikram Nair,+13055550105,vikram.nair@example.com,Miami FL',
  'Sneha Iyer,+12155550106,sneha.iyer@example.com,Philadelphia PA',
  'Karthik Rao,+12025550107,karthik.rao@example.com,Washington DC',
  'Neha Gupta,+13125550108,neha.gupta@example.com,Chicago IL',
  'Siddharth Verma,+15125550109,siddharth.verma@example.com,Austin TX',
  'Divya Krishnan,+17135550110,divya.krishnan@example.com,Houston TX',
  'Arjun Malhotra,+12145550111,arjun.malhotra@example.com,Dallas TX',
  'Meera Joshi,+16125550112,meera.joshi@example.com,Minneapolis MN',
  'Nikhil Kapoor,+13145550113,nikhil.kapoor@example.com,St Louis MO',
  'Kavya Menon,+16155550114,kavya.menon@example.com,Nashville TN',
  'Rahul Desai,+13035550115,rahul.desai@example.com,Denver CO',
  'Pooja Bhat,+16025550116,pooja.bhat@example.com,Phoenix AZ',
  'Varun Kulkarni,+18015550117,varun.kulkarni@example.com,Salt Lake City UT',
  'Isha Bansal,+15055550118,isha.bansal@example.com,Albuquerque NM',
  'Aditya Jain,+14085550119,aditya.jain@example.com,San Jose CA',
  'Tanvi Chatterjee,+14155550120,tanvi.chatterjee@example.com,San Francisco CA',
  'Manish Tiwari,+12135550121,manish.tiwari@example.com,Los Angeles CA',
  'Shruti Sengupta,+12065550122,shruti.sengupta@example.com,Seattle WA',
  'Deepak Yadav,+15035550123,deepak.yadav@example.com,Portland OR',
  'Nandini Bose,+16195550124,nandini.bose@example.com,San Diego CA',
  'Harshvardhan Singh,+17025550125,harsh.singh@example.com,Las Vegas NV',
].join('\n');

function parseCsvText(raw: string): Array<{ name: string; phone: string; email?: string; location?: string }> {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitRow = (line: string) =>
    line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));

  const first = splitRow(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = first.some((h) =>
    ['name', 'phone', 'mobile', 'email', 'location', 'city', 'fullname'].includes(h)
  );

  const startIdx = hasHeader ? 1 : 0;
  const nameIdx = hasHeader ? first.findIndex((h) => h.includes('name')) : 0;
  const phoneIdx = hasHeader ? first.findIndex((h) => h.includes('phone') || h.includes('mobile')) : 1;
  const emailIdx = hasHeader ? first.findIndex((h) => h.includes('email')) : 2;
  const locIdx = hasHeader ? first.findIndex((h) => h.includes('loc') || h.includes('city') || h.includes('state')) : 3;

  const out: Array<{ name: string; phone: string; email?: string; location?: string }> = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const phone = cols[phoneIdx >= 0 ? phoneIdx : 1] || '';
    if (!phone) continue;
    out.push({
      name: cols[nameIdx >= 0 ? nameIdx : 0] || 'Unknown Lead',
      phone,
      email: emailIdx >= 0 ? cols[emailIdx] || '' : '',
      location: locIdx >= 0 ? cols[locIdx] || '' : '',
    });
  }
  return out;
}

export default function CallSheetsPage() {
  const navigate = useNavigate();
  const [sheets, setSheets] = useState<CallSheetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [sheetName, setSheetName] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileLeads, setFileLeads] = useState<Array<{ name: string; phone: string; email?: string; location?: string }> | null>(null);
  const [csvText, setCsvText] = useState('');
  const [uploadProgress, setUploadProgress] = useState<{ sent: number; total: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [inspectSheet, setInspectSheet] = useState<CallSheetRecord | null>(null);
  const [inspectLeads, setInspectLeads] = useState<CallLeadRecord[]>([]);
  const [inspectLoading, setInspectLoading] = useState(false);

  const fetchSheets = async () => {
    setLoading(true);
    try {
      const data = await CallAssignService.getSheets();
      setSheets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSheets();
  }, []);

  const parsedPreview = useMemo(
    () => (fileLeads !== null ? fileLeads : parseCsvText(csvText)),
    [fileLeads, csvText]
  );

  const totals = useMemo(() => {
    return {
      sheets: sheets.length,
      usable: sheets.reduce((s, x) => s + (x.usableLeads || 0), 0),
      pool: sheets.reduce((s, x) => s + (x.remainingPool || 0), 0),
      completed: sheets.reduce((s, x) => s + (x.completedCount || 0), 0),
    };
  }, [sheets]);

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ananya-taxco-lead-sheet-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFileName(file.name);
    if (!sheetName) setSheetName(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result || ''));
      setFileLeads(parsed);
      setCsvText('');
    };
    reader.readAsText(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!sheetName.trim()) {
      setError('Please enter a sheet name.');
      return;
    }
    if (parsedPreview.length === 0) {
      setError('No valid leads found. Upload a CSV or paste rows (Name, Phone, Email, Location).');
      return;
    }

    const CHUNK_SIZE = 500;
    const total = parsedPreview.length;
    setSubmitting(true);
    setUploadProgress({ sent: 0, total });

    try {
      const firstChunk = parsedPreview.slice(0, CHUNK_SIZE);
      const created = await CallAssignService.createSheet({
        name: sheetName.trim(),
        fileName,
        leads: firstChunk,
      });
      setUploadProgress({ sent: firstChunk.length, total });

      for (let i = CHUNK_SIZE; i < total; i += CHUNK_SIZE) {
        const chunk = parsedPreview.slice(i, i + CHUNK_SIZE);
        await CallAssignService.appendSheetChunk(created.id, chunk);
        setUploadProgress({ sent: Math.min(i + CHUNK_SIZE, total), total });
      }

      setShowUpload(false);
      setSheetName('');
      setFileName('');
      setFileLeads(null);
      setCsvText('');
      setUploadProgress(null);
      await fetchSheets();
    } catch (err: any) {
      setError(err.message || 'Failed to upload sheet');
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleInspect = async (sheet: CallSheetRecord) => {
    setInspectSheet(sheet);
    setInspectLoading(true);
    try {
      const details = await CallAssignService.getSheetDetails(sheet.id);
      setInspectLeads(details.leads || []);
    } catch (err) {
      console.error(err);
    } finally {
      setInspectLoading(false);
    }
  };

  const handleDelete = async (sheet: CallSheetRecord) => {
    if (!confirm(`Delete sheet "${sheet.name}" and all its leads?`)) return;
    try {
      await CallAssignService.deleteSheet(sheet.id, 'all');
      await fetchSheets();
    } catch (err: any) {
      alert(err.message || 'Failed to delete sheet');
    }
  };

  const columns: Column<CallSheetRecord>[] = [
    {
      key: 'name',
      header: 'Sheet Name',
      cell: (row) => (
        <div className="min-w-[180px]">
          <p className="font-medium text-text-dark">{row.name}</p>
          <p className="text-[11px] text-text-light">
            {row.fileName || 'Manual CSV Upload'} •{' '}
            {new Date(row.createdAt).toLocaleDateString()}
          </p>
        </div>
      ),
    },
    {
      key: 'usableLeads',
      header: 'Usable Leads',
      cell: (row) => (
        <div className="tabular-nums">
          <p className="font-medium text-text-dark">{row.usableLeads}</p>
          {row.duplicateRows > 0 && (
            <p className="text-[11px] text-amber-600">{row.duplicateRows} dupes skipped</p>
          )}
        </div>
      ),
    },
    {
      key: 'remainingPool',
      header: 'Pool / Assigned',
      cell: (row) => {
        const pct =
          row.usableLeads > 0 ? Math.round((row.assignedCount / row.usableLeads) * 100) : 0;
        return (
          <div className="min-w-[140px] space-y-1">
            <div className="flex justify-between text-[11px] tabular-nums">
              <span className="text-brand-primary font-medium">{row.assignedCount} assigned</span>
              <span className="text-text-light">{row.remainingPool} left</span>
            </div>
            <div className="h-1.5 w-full bg-bg-subtle rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-primary rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'completedCount',
      header: 'Calls Done',
      cell: (row) => (
        <span className="font-medium text-emerald-700 tabular-nums">{row.completedCount}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            disabled={row.remainingPool === 0}
            onClick={() => navigate(`/call-assign/give-data?sheetId=${row.id}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-40"
            title="Assign leads from this sheet"
          >
            <Split className="w-3.5 h-3.5" />
            Assign
          </button>
          <button
            type="button"
            onClick={() => handleInspect(row)}
            className="p-1.5 rounded-sm bg-bg-light text-text-mid hover:bg-brand-primary/10 hover:text-brand-primary transition-colors cursor-pointer"
            title="View Leads"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-1.5 rounded-sm bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            title="Delete Sheet"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout onRefresh={fetchSheets} isRefreshing={loading}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-text-dark font-heading">
            Lead Sheets
          </h2>
          <p className="text-xs sm:text-sm text-text-light mt-0.5">
            Upload calling lists (CSV), deduplicate phone numbers, and assign leads to your staff.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white border border-border-subtle hover:bg-bg-light text-text-dark text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-brand-primary" />
            Sample CSV
          </button>
          <button
            type="button"
            onClick={() => navigate('/call-assign/give-data')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white border border-border-subtle hover:bg-bg-light text-text-dark text-xs font-medium cursor-pointer"
          >
            <Split className="w-3.5 h-3.5 text-brand-primary" />
            Give Data Today
          </button>
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white text-xs font-medium shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Upload Sheet
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <StatsGrid>
        <StatCard
          label="Total Sheets"
          value={totals.sheets}
          icon={FileSpreadsheet}
          tone="primary"
        />
        <StatCard
          label="Total Leads"
          value={totals.usable}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="Remaining Pool"
          value={totals.pool}
          icon={Split}
          tone="amber"
        />
        <StatCard
          label="Calls Completed"
          value={totals.completed}
          icon={PhoneCall}
          tone="emerald"
        />
      </StatsGrid>

      <DataTable
        data={sheets}
        columns={columns}
        getRowId={(r) => r.id}
        searchable={false}
        emptyMessage="No lead sheets uploaded yet"
        emptySubtext="Upload a CSV file or paste lead rows to start assigning calls to staff."
        footerLabel="Ananya Tax Co • Lead Sheets"
      />

      {/* Upload Sheet Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-medium text-text-dark">Upload Call Lead Sheet</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-5 space-y-4 text-xs">
              {error && (
                <div className="p-2.5 rounded-sm bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="font-medium text-text-dark">Sheet Name *</label>
                <input
                  required
                  type="text"
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  placeholder="e.g. Texas Tax Leads - Dec 2026"
                  className="w-full mt-1 px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="p-3.5 rounded-sm bg-bg-light border border-border-subtle space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-dark">Required Sheet Format (CSV)</span>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-white border border-border-subtle hover:border-brand-primary/50 text-brand-primary font-medium text-[11px] cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Download Template
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-[11px] font-mono bg-white p-2 rounded-sm border border-border-subtle text-text-dark">
                  <span>Name</span>
                  <span>Phone *</span>
                  <span>Email</span>
                  <span>Location</span>
                </div>
                <p className="text-[11px] text-text-light">
                  Only <strong>Phone</strong> is required. Duplicate phone numbers are automatically skipped on upload.
                </p>
              </div>
              <div>
                <label className="font-medium text-text-dark block mb-1">
                  Upload CSV File (optional)
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFilePick}
                  className="w-full text-xs text-text-mid file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border-0 file:bg-brand-primary/10 file:text-brand-primary file:font-medium cursor-pointer"
                />
                {fileLeads !== null && (
                  <div className="mt-2 px-3 py-2 rounded-sm bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-[11px] text-emerald-800">
                    <span className="truncate font-medium">
                      Loaded <strong>{fileLeads.length.toLocaleString()}</strong> rows from {fileName} (uploads in 500-row chunks)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFileLeads(null);
                        setFileName('');
                      }}
                      className="text-rose-600 hover:underline font-semibold shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
              {fileLeads === null && (
                <div>
                  <label className="font-medium text-text-dark block mb-1">
                    Or Paste Lead Rows (CSV)
                  </label>
                  <textarea
                    rows={5}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={SAMPLE_CSV}
                    className="w-full px-3 py-2 rounded-sm border border-border-subtle bg-bg-light focus:bg-white focus:outline-none focus:border-brand-primary font-mono text-[11px]"
                  />
                </div>
              )}
              {uploadProgress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-text-mid font-medium tabular-nums">
                    <span>Uploading leads in chunks...</span>
                    <span>
                      {uploadProgress.sent.toLocaleString()} / {uploadProgress.total.toLocaleString()} (
                      {Math.round((uploadProgress.sent / Math.max(1, uploadProgress.total)) * 100)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-primary transition-all duration-200"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((uploadProgress.sent / Math.max(1, uploadProgress.total)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              <div>
                {parsedPreview.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <p className="text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Ready to import {parsedPreview.length} lead rows (previewing first {Math.min(5, parsedPreview.length)})
                    </p>
                    <div className="border border-border-subtle rounded-sm overflow-hidden max-h-36 overflow-y-auto">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-slate-100 text-text-light uppercase text-[10px]">
                          <tr>
                            <th className="px-2.5 py-1.5">Name</th>
                            <th className="px-2.5 py-1.5">Phone</th>
                            <th className="px-2.5 py-1.5">Email</th>
                            <th className="px-2.5 py-1.5">Location</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle bg-white">
                          {parsedPreview.slice(0, 5).map((r, i) => (
                            <tr key={i}>
                              <td className="px-2.5 py-1 font-medium text-text-dark truncate max-w-[120px]">{r.name}</td>
                              <td className="px-2.5 py-1 font-mono text-text-mid">{r.phone}</td>
                              <td className="px-2.5 py-1 text-text-mid truncate max-w-[130px]">{r.email || '—'}</td>
                              <td className="px-2.5 py-1 text-text-mid truncate max-w-[100px]">{r.location || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="px-4 py-2 rounded-sm border border-border-subtle text-text-dark hover:bg-bg-light cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-sm bg-brand-primary hover:bg-brand-secondary text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Importing...' : 'Create Sheet & Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Sheet Leads Modal */}
      {inspectSheet && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-sm border border-border-subtle shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-bg-light border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-text-dark">{inspectSheet.name}</h3>
                <p className="text-[11px] text-text-light">
                  {inspectSheet.usableLeads} leads • {inspectSheet.assignedCount} assigned •{' '}
                  {inspectSheet.remainingPool} left in pool
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSheet(null)}
                className="p-1 text-text-light hover:text-text-dark cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              {inspectLoading ? (
                <div className="p-8 text-center text-xs text-text-light">Loading leads...</div>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 border-b border-border-subtle text-[10px] uppercase tracking-wider text-text-light sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5">Lead</th>
                      <th className="px-4 py-2.5">Phone</th>
                      <th className="px-4 py-2.5">Location</th>
                      <th className="px-4 py-2.5">Assigned To</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {inspectLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-bg-light">
                        <td className="px-4 py-2.5 font-medium text-text-dark">{lead.name}</td>
                        <td className="px-4 py-2.5 font-mono text-text-mid">{lead.phone}</td>
                        <td className="px-4 py-2.5 text-text-mid">{lead.location || '—'}</td>
                        <td className="px-4 py-2.5">
                          {lead.assignedToName ? (
                            <span className="text-brand-accent font-medium">{lead.assignedToName}</span>
                          ) : (
                            <span className="text-text-light italic">Unassigned Pool</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-sm bg-bg-light border border-border-subtle text-[10px] font-medium">
                            {lead.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
