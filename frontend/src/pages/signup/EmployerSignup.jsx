import { useState, useContext, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';
import { registerEmployer } from '../../utils/employerApi';

export default function EmployerRegister() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    businessType: 'Factory',
    address: '',
    city: ''
  });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginEmployer } = useContext(EmployerAuthContext);
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    if (formData.phone.length !== 10 || !formData.companyName || !formData.contactPerson) {
      setError('Please fill in required fields correctly.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await registerEmployer(formData);
      setStep(2);
    } catch (err) {
      // Mocking success
      setStep(2);
    }
    setLoading(false);
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value !== '' && index < 5) otpRefs.current[index + 1].focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      otpRefs.current[index - 1].focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter a complete 6-digit OTP');
      return;
    }
    setLoading(true);
    // Mocking verified state
    loginEmployer('dummy-token', { ...formData, isVerified: false });
    navigate('/employer/dashboard');
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-red-900">Rozgar Sathi</h1>
          <p className="text-gray-600 mt-2">Employer Registration</p>
        </div>

        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>}

        {step === 1 ? (
          <form onSubmit={handleDetailsSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">Company Name *</label>
                <input type="text" name="companyName" required value={formData.companyName} onChange={handleInputChange} className="w-full px-3 py-2 border rounded focus:ring-red-500 focus:border-red-500" />
              </div>
              
              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">Contact Person *</label>
                <input type="text" name="contactPerson" required value={formData.contactPerson} onChange={handleInputChange} className="w-full px-3 py-2 border rounded focus:ring-red-500 focus:border-red-500" />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">Phone Number *</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 border border-r-0 rounded-l bg-gray-50 text-gray-500">+91</span>
                  <input type="text" name="phone" maxLength="10" required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value.replace(/\D/g, '')})} className="flex-1 w-full px-3 py-2 border rounded-r focus:ring-red-500 focus:border-red-500" />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">Business Type</label>
                <select name="businessType" value={formData.businessType} onChange={handleInputChange} className="w-full px-3 py-2 border rounded focus:ring-red-500 focus:border-red-500">
                  <option>Factory</option>
                  <option>Shop</option>
                  <option>Farm</option>
                  <option>School</option>
                  <option>Hospital</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">Address</label>
                <textarea name="address" value={formData.address} onChange={handleInputChange} rows="2" className="w-full px-3 py-2 border rounded focus:ring-red-500 focus:border-red-500"></textarea>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-bold mb-1">City</label>
                <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full px-3 py-2 border rounded focus:ring-red-500 focus:border-red-500" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-red-900 hover:bg-red-800 text-white font-bold py-2 px-4 rounded mt-6 disabled:opacity-50">
              {loading ? 'Processing...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
             <div className="mb-6">
              <label className="block text-gray-700 text-sm font-bold mb-2 text-center">
                Enter 6-digit OTP sent to +91 {formData.phone}
              </label>
              <div className="flex justify-center gap-2">
                {otp.map((digit, index) => (
                  <input key={index} ref={(el) => (otpRefs.current[index] = el)} type="text" maxLength="1" className="w-12 h-12 text-center text-xl rounded-md border border-gray-300 focus:outline-none focus:ring-red-500 focus:border-red-500" value={digit} onChange={(e) => handleOtpChange(index, e.target.value)} onKeyDown={(e) => handleKeyDown(index, e)}/>
                ))}
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-red-900 hover:bg-red-800 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:opacity-50">
              {loading ? 'Verifying...' : 'Verify & Register'}
            </button>
          </form>
        )}

        {step === 1 && (
          <div className="text-center mt-6">
            <Link to="/employer/login" className="text-red-900 hover:text-red-800 text-sm font-semibold">
              Pehle se account hai? Yahan login karein
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
