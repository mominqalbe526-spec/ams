import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Upload, Save, UserCheck, Briefcase, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast'; // 🔥 1. IMPORT TOAST

export default function AddEmployeeModal({ isOpen, onClose, onRefresh, employeeToEdit = null }) {
  if (!isOpen) return null;

  const initialForm = {
    token_no: '', name: '', father_name: '', cnic: '', designation: '',
    gender: 'Male', marital_status: 'Single', kids_count: 0,
    email: '', mobile_no: '', address: '',
    dob: '', joining_date: '',
    eobi_no: '', ss_no: '', eobi_amount: '', // 🔥 ADDED: EOBI AMOUNT
    basic_salary: '', bank_name: '', bank_account: ''
  };

  const [formData, setFormData] = useState(initialForm);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (employeeToEdit) {
      setFormData({
        token_no: employeeToEdit.token_no,
        name: employeeToEdit.name,
        father_name: employeeToEdit.father_name || '',
        cnic: employeeToEdit.cnic,
        designation: employeeToEdit.designation,
        gender: employeeToEdit.gender || 'Male',
        marital_status: employeeToEdit.marital_status || 'Single',
        kids_count: employeeToEdit.kids_count || 0,
        email: employeeToEdit.email || '',
        mobile_no: employeeToEdit.mobile_no || '',
        address: employeeToEdit.address || '',
        dob: employeeToEdit.date_of_birth || '',
        joining_date: employeeToEdit.joining_date || '',
        eobi_no: employeeToEdit.eobi_no || '',
        ss_no: employeeToEdit.ss_no || '',
        eobi_amount: employeeToEdit.eobi_amount || '', // 🔥 Load Existing Value
        basic_salary: employeeToEdit.basic_salary,
        bank_name: employeeToEdit.bank_name || '',
        bank_account: employeeToEdit.bank_account || ''
      });
      if (employeeToEdit.image_url) {
        setPreview(`http://localhost:8000/${employeeToEdit.image_url}`);
      }
    } else {
        setFormData(initialForm);
        setPreview(null);
    }
  }, [employeeToEdit]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(formData).forEach(key => {
        if(formData[key] !== null && formData[key] !== undefined) 
            data.append(key, formData[key]);
    });
    if (image) data.append('file', image);

    try {
      if (employeeToEdit) {
        await axios.put(`http://localhost:8000/employees/${employeeToEdit.id}`, data, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Profile Updated Successfully!'); // 🔥 TOAST SUCCESS
      } else {
        await axios.post('http://localhost:8000/employees/', data, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('New Employee Added!'); // 🔥 TOAST SUCCESS
      }
      onRefresh();
      onClose();
    } catch (error) {
      toast.error('Error saving data. Check Token/CNIC unique constraints.'); // 🔥 TOAST ERROR
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex justify-between items-center sticky top-0 z-10 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg"><UserCheck size={24}/></div>
            <div>
                <h2 className="text-xl font-bold">{employeeToEdit ? 'Edit Profile' : 'New Registration'}</h2>
                <p className="text-slate-400 text-xs">Complete Employee Database Form</p>
            </div>
          </div>
          <button onClick={onClose} className="hover:bg-slate-700 p-2 rounded-full transition"><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Photo & IDs */}
          <div className="lg:col-span-3 space-y-6">
            <div className="flex flex-col items-center">
                <div className="w-40 h-40 rounded-full border-4 border-slate-100 overflow-hidden relative bg-slate-50 mb-4 shadow-inner group">
                    {preview ? <img src={preview} alt="Preview" className="w-full h-full object-cover" /> : <div className="flex items-center justify-center h-full text-slate-300 font-bold">No Photo</div>}
                    <label className="absolute inset-0 bg-black/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition">
                        <Upload size={24} />
                        <input type="file" onChange={handleImageChange} className="hidden" accept="image/*" />
                    </label>
                </div>
                <p className="text-xs text-slate-400 font-medium">Click to upload image</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-3 text-sm border-b pb-2">Mandatory IDs</h3>
                <Input label="Token No *" name="token_no" type="number" value={formData.token_no} onChange={handleChange} required />
                <Input label="CNIC *" name="cnic" value={formData.cnic} onChange={handleChange} required placeholder="36103-XXXXXXX-X" />
            </div>
          </div>

          {/* Right Column: Details */}
          <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <Section title="Personal Information" icon={<UserCheck size={18}/>}>
                <Input label="Full Name *" name="name" value={formData.name} onChange={handleChange} required />
                <Input label="Father Name" name="father_name" value={formData.father_name} onChange={handleChange} />
                <div className="grid grid-cols-2 gap-4">
                    <Select label="Gender" name="gender" value={formData.gender} onChange={handleChange} options={['Male', 'Female']} />
                    <Select label="Marital" name="marital_status" value={formData.marital_status} onChange={handleChange} options={['Single', 'Married']} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Kids Count" name="kids_count" type="number" value={formData.kids_count} onChange={handleChange} />
                    <Input label="DOB" name="dob" type="date" value={formData.dob} onChange={handleChange} />
                </div>
            </Section>

            <Section title="Contact Details" icon={<Briefcase size={18}/>}>
                <Input label="Mobile No" name="mobile_no" value={formData.mobile_no} onChange={handleChange} />
                <Input label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
                <Input label="Address" name="address" value={formData.address} onChange={handleChange} />
            </Section>

            <Section title="Job & Official" icon={<Briefcase size={18}/>}>
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Designation *" name="designation" value={formData.designation} onChange={handleChange} required />
                    <Input label="Joining Date" name="joining_date" type="date" value={formData.joining_date} onChange={handleChange} />
                </div>
                
                {/* 🔥 EOBI Section */}
                <div className="grid grid-cols-3 gap-3 bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <Input label="EOBI No" name="eobi_no" value={formData.eobi_no} onChange={handleChange} />
                    <Input label="SS No" name="ss_no" value={formData.ss_no} onChange={handleChange} />
                    <Input label="EOBI Deduct (Rs)" name="eobi_amount" type="number" value={formData.eobi_amount} onChange={handleChange} placeholder="e.g. 500" />
                </div>
            </Section>

            <Section title="Financials" icon={<DollarSign size={18}/>}>
                <Input label="Basic Salary *" name="basic_salary" type="number" value={formData.basic_salary} onChange={handleChange} required />
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Bank Name" name="bank_name" value={formData.bank_name} onChange={handleChange} />
                    <Input label="Account No" name="bank_account" value={formData.bank_account} onChange={handleChange} />
                </div>
            </Section>
          </div>

          {/* Footer Actions */}
          <div className="lg:col-span-12 flex justify-end pt-4 border-t border-slate-100">
             <button type="button" onClick={onClose} className="mr-4 px-6 py-2 text-slate-500 font-bold hover:bg-slate-100 rounded-lg">Cancel</button>
             <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg shadow-lg font-bold flex items-center gap-2 transition-transform transform active:scale-95">
                <Save size={20} /> {employeeToEdit ? 'Update Profile' : 'Save Employee'}
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const Section = ({ title, icon, children }) => (
    <div className="col-span-2 md:col-span-1 bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wider border-b pb-2 text-blue-600">
            {icon} {title}
        </h3>
        <div className="space-y-4">{children}</div>
    </div>
);

const Input = ({ label, ...props }) => (
    <div className="flex flex-col gap-1">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{label}</label>
        <input {...props} className="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white text-sm transition-all" />
    </div>
);

const Select = ({ label, options, ...props }) => (
    <div className="flex flex-col gap-1">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{label}</label>
        <select {...props} className="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-sm transition-all">
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);