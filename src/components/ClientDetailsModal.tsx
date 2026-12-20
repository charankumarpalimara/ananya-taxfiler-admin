
import React, { useState, useEffect } from 'react';
import {
  X, Building, Mail, Phone, Calendar, UserCheck, FileText, CheckCircle2,
  Tag, Download, ExternalLink, ShieldCheck, CreditCard, Home, Users,
  Sparkles, Loader2, Save, AlertCircle, Eye
} from 'lucide-react';
import { Client, ClientStatus, ClientType, UserFullDetails, UserDocument } from '@/types';
import { API_BASE_URL } from '@/services/api.config';
import { DocumentsService } from '@/services/documents.service';
import { ClientsService } from '@/services/clients.service';

export interface ClientDetailsModalProps {
  client: Client;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Client>) => Promise<void>;
}

const FILING_STATUS_STEPS = [
  'Not Started',
  'Documents Uploaded',
  'Under Review & Estimation',
  'Tax Draft Prepared',
  'Client Review & Approval',
  'Filed with IRS',
  'Accepted by IRS / Refund Issued',
];

export default function ClientDetailsModal({ client, onClose, onUpdate }: ClientDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'taxpayer' | 'dependents' | 'address' | 'identity_bank' | 'documents'>('overview');
  const [fullDetails, setFullDetails] = useState<UserFullDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(true);

  const [formData, setFormData] = useState({
    clientName: client.clientName,
    companyName: client.companyName || '',
    email: client.email,
    phone: client.phone,
    clientType: client.clientType,
    assignedCPA: client.assignedCPA || 'David Miller, CPA',
    taxYear: client.taxYear || '2025',
    status: client.status,
    filingStatus: client.filingStatus || 'Documents Uploaded',
    notes: client.notes || '',
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [docActionLoading, setDocActionLoading] = useState<string | null>(null);

  // Fetch complete client information from backend
  useEffect(() => {
    let isMounted = true;
    const loadFullDetails = async () => {
      setLoadingDetails(true);
      try {
        const data = await ClientsService.getClientFullDetails(client.id);
        if (isMounted && data) {
          setFullDetails(data);
          if (data.user) {
            setFormData((prev) => ({
              ...prev,
              clientName: data.user.fullName || prev.clientName,
              email: data.user.email || prev.email,
              phone: data.user.phone || prev.phone,
              filingStatus: data.user.filingStatus || prev.filingStatus,
              status: data.user.portalStatus || prev.status,
              assignedCPA: data.user.assignedCPA || prev.assignedCPA,
              notes: data.user.notes || prev.notes,
            }));
          }
        }
      } catch (err) {
        console.warn('Error loading full client profile details:', err);
      } finally {
        if (isMounted) setLoadingDetails(false);
      }
    };

    loadFullDetails();
    return () => {
      isMounted = false;
    };
  }, [client.id]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onUpdate(client.id, formData);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Error updating client:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentStatusChange = async (docId: string, newStatus: 'Pending Review' | 'Approved' | 'Rejected') => {
    setDocActionLoading(docId);
    try {
      await DocumentsService.updateDocumentStatus(docId, newStatus);
      if (fullDetails?.documents) {
        setFullDetails({
          ...fullDetails,
          documents: fullDetails.documents.map((d) => (d.id === docId ? { ...d, status: newStatus } : d)),
        });
      }
    } catch (err) {
      console.error('Failed to update document status:', err);
    } finally {
      setDocActionLoading(null);
    }
  };

  // Helper to resolve document download URL
  const getDownloadUrl = (path?: string) => {
    if (!path) return '#';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const base = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const tabs = [
    { id: 'overview', label: 'Overview & Status', icon: FileText },
    { id: 'taxpayer', label: 'Taxpayer & Spouse', icon: UserCheck },
    { id: 'dependents', label: `Dependents (${fullDetails?.dependents?.length || 0})`, icon: Sparkles },
    { id: 'address', label: 'Address & Contact', icon: Home },
    { id: 'identity_bank', label: 'Identity & Bank', icon: CreditCard },
    { id: 'documents', label: `Documents (${fullDetails?.documents?.length || 0})`, icon: Download },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-brand-blue-dark via-brand-primary to-brand-secondary text-white flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-brand-gold-light font-black text-base border border-white/20">
              {client.clientName?.[0] || 'C'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base font-heading tracking-wide text-white">{client.clientName}</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/20 text-white border border-white/30">
                  {client.id}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-accent/20 text-brand-gold-light border border-brand-accent/30">
                  {formData.filingStatus}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium">
                {client.companyName || 'Individual Tax Account'} &bull; {client.email} &bull; {client.phone}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-2 rounded-xl hover:bg-white/10 cursor-pointer transition-colors"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tab Navigation */}
        <div className="px-6 pt-3 pb-2 border-b border-border-subtle bg-bg-light flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                type="button"
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${isActive
                    ? 'bg-brand-primary text-white shadow-sm border border-brand-primary'
                    : 'text-text-mid hover:text-text-dark hover:bg-bg-subtle'
                  }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-brand-gold-light' : 'text-text-light'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="p-6 text-xs overflow-y-auto flex-1 space-y-6">
          {savedSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold">Client record and tax filing status updated successfully!</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW & STATUS */}
          {activeTab === 'overview' && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Filing Status Workflow Progress Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-brand-primary/5 to-brand-secondary/10 border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black uppercase text-brand-primary tracking-wider">IRS Tax Filing Progression</h4>
                    <p className="text-[11px] text-text-mid">Update client's status as their return advances through preparation and IRS filing.</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-brand-primary text-white font-extrabold text-[11px] shadow-sm">
                    {formData.filingStatus}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Tax Filing Step</label>
                    <select
                      value={formData.filingStatus}
                      onChange={(e) => setFormData({ ...formData, filingStatus: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-white font-bold text-xs text-text-dark focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
                    >
                      {FILING_STATUS_STEPS.map((step) => (
                        <option key={step} value={step}>{step}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Portal Account Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as ClientStatus })}
                      className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-white font-bold text-xs text-slate-900 focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
                    >
                      <option value="Active">Active</option>
                      <option value="Onboarding">Onboarding</option>
                      <option value="Filing Pending">Filing Pending</option>
                      <option value="Completed">Completed</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Client Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Client Full Name</label>
                  <input
                    type="text"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Assigned CPA</label>
                  <input
                    type="text"
                    value={formData.assignedCPA}
                    onChange={(e) => setFormData({ ...formData, assignedCPA: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              </div>

              {/* Staff CPA Notes */}
              <div>
                <label className="text-xs font-bold text-slate-700">CPA Staff Notes & Tax Return Comments</label>
                <textarea
                  rows={4}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Add internal notes regarding this client's documents, deductions, Schedule C, IRS correspondence..."
                  className="w-full mt-1 p-3 rounded-xl border border-slate-200 font-medium text-xs focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 btn-brand-primary text-xs flex items-center gap-2 cursor-pointer shadow-md shadow-brand-primary/25 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save Client Updates</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: TAXPAYER & SPOUSE */}
          {activeTab === 'taxpayer' && (
            <div className="space-y-6">
              {/* Primary Taxpayer */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-brand-accent" /> Primary Taxpayer Details
                </h4>
                {fullDetails?.taxpayer ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-700">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Full Name</span>
                      <span className="font-bold text-slate-900 text-xs">
                        {`${fullDetails.taxpayer.firstName || ''} ${fullDetails.taxpayer.middleName || ''} ${fullDetails.taxpayer.lastName || ''}`.trim() || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">SSN / ITIN</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">{fullDetails.taxpayer.ssn || 'Not provided'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Date of Birth</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.taxpayer.dob || 'Not provided'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Filing Status</span>
                      <span className="font-bold text-brand-secondary text-xs">{fullDetails.taxpayer.filingStatus || 'Single'}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Occupation</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.taxpayer.occupation || 'N/A'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">User has not submitted primary taxpayer personal details yet.</p>
                )}
              </div>

              {/* Spouse Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-brand-accent" /> Spouse Personal Details
                </h4>
                {fullDetails?.spouse && fullDetails.spouse.firstName ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-700">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Spouse Name</span>
                      <span className="font-bold text-slate-900 text-xs">
                        {`${fullDetails.spouse.firstName || ''} ${fullDetails.spouse.middleName || ''} ${fullDetails.spouse.lastName || ''}`.trim()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Spouse SSN</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">{fullDetails.spouse.ssn || 'Not provided'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Spouse DOB</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.spouse.dob || 'Not provided'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No spouse details recorded for this account.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: DEPENDENTS */}
          {activeTab === 'dependents' && (
            <div className="space-y-4">
              <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider">Claimed Dependents</h4>
              {fullDetails?.dependents && fullDetails.dependents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fullDetails.dependents.map((dep, idx) => (
                    <div key={dep.id || dep._id || idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-brand-primary text-xs">
                          {dep.name || `${dep.firstName || ''} ${dep.lastName || ''}`.trim() || `Dependent #${idx + 1}`}
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full badge-primary">
                          {dep.relationship || 'Child'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        <div>
                          <span className="text-slate-400 block">SSN:</span>
                          <span className="font-mono font-bold text-slate-900">{dep.ssn || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Date of Birth:</span>
                          <span className="font-bold text-slate-900">{dep.dob || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic py-4 text-center">No dependents claimed by this client.</p>
              )}
            </div>
          )}

          {/* TAB 4: ADDRESS & CONTACT */}
          {activeTab === 'address' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider">Current Residential Address</h4>
                  {fullDetails?.address?.currentAddress ? (
                    <div className="space-y-1 text-slate-700 text-xs">
                      <p className="font-bold text-slate-900">{fullDetails.address.currentAddress.street || 'Street not set'}</p>
                      <p>
                        {fullDetails.address.currentAddress.city || ''}, {fullDetails.address.currentAddress.state || ''} {fullDetails.address.currentAddress.zipCode || ''}
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-400 italic">No current address entered.</p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider">Tax Year 2024 Filing Address</h4>
                  {fullDetails?.address?.taxYearAddress ? (
                    <div className="space-y-1 text-slate-700 text-xs">
                      <p className="font-bold text-slate-900">{fullDetails.address.taxYearAddress.street || 'Street not set'}</p>
                      <p>
                        {fullDetails.address.taxYearAddress.city || ''}, {fullDetails.address.taxYearAddress.state || ''} {fullDetails.address.taxYearAddress.zipCode || ''}
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-400 italic">No tax year address entered.</p>
                  )}
                </div>
              </div>

              {/* Contact Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider">Contact Communication Details</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-700">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Primary Email</span>
                    <span className="font-bold text-slate-900 text-xs">{fullDetails?.contact?.email || client.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Primary Phone</span>
                    <span className="font-bold text-slate-900 text-xs">{fullDetails?.contact?.phone || client.phone}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Alternate Email</span>
                    <span className="font-bold text-slate-900 text-xs">{fullDetails?.contact?.alternateEmail || 'None'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Alternate Phone</span>
                    <span className="font-bold text-slate-900 text-xs">{fullDetails?.contact?.alternatePhone || 'None'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: IDENTITY & BANK */}
          {activeTab === 'identity_bank' && (
            <div className="space-y-6">
              {/* Identity Verification */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Identity Verification (Driver's License / State ID)
                </h4>
                {fullDetails?.identity ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-700">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">License / ID Number</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">{fullDetails.identity.licenseNumber || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">State of Issue</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.identity.stateOfIssue || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Expiration Date</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.identity.expirationDate || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">License Document</span>
                      {fullDetails.identity.licenseDocument ? (
                        <a
                          href={getDownloadUrl(fullDetails.identity.licenseDocument)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-brand-primary hover:text-brand-secondary font-bold underline text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" /> View ID File
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">No file attached</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No identity verification record submitted.</p>
                )}
              </div>

              {/* Bank Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-brand-accent" /> Bank Details (IRS Direct Deposit / Refund Account)
                </h4>
                {fullDetails?.bank ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-slate-700">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Bank Name</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.bank.bankName || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Account Type</span>
                      <span className="font-bold text-brand-secondary text-xs">{fullDetails.bank.accountType || 'Checking'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Account Number</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">{fullDetails.bank.accountNumber || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Routing Number (ABA)</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">{fullDetails.bank.routingNumber || 'N/A'}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Account Holder Name</span>
                      <span className="font-bold text-slate-900 text-xs">{fullDetails.bank.accountHolderName || 'N/A'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No bank direct deposit details recorded yet.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: SUBMITTED DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-brand-primary uppercase tracking-wider">Uploaded Tax Documents</h4>
                  <p className="text-[11px] text-slate-500">All W-2s, 1099s, and tax files uploaded by this user in their dashboard.</p>
                </div>
                <span className="text-xs font-bold text-slate-600">
                  {fullDetails?.documents?.length || 0} Total Files
                </span>
              </div>

              {fullDetails?.documents && fullDetails.documents.length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  {fullDetails.documents.map((doc) => (
                    <div key={doc.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-brand-primary/10 text-brand-primary shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{doc.fileName}</div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            <span className="font-bold text-brand-primary">{doc.documentType}</span> &bull; {doc.person} &bull; {(doc.fileSize / 1024).toFixed(1)} KB
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Uploaded on {new Date(doc.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${doc.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : doc.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                          {doc.status || 'Pending Review'}
                        </span>

                        {/* Quick Status Review Toggles */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={docActionLoading === doc.id}
                            onClick={() => handleDocumentStatusChange(doc.id, 'Approved')}
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] border border-emerald-200 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={docActionLoading === doc.id}
                            onClick={() => handleDocumentStatusChange(doc.id, 'Rejected')}
                            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] border border-rose-200 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>

                        {/* Download / View Button */}
                        <a
                          href={getDownloadUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-xl btn-brand-primary text-[11px] font-bold flex items-center gap-1.5 shadow-xs transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>View</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-medium">No documents uploaded by this user yet.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
