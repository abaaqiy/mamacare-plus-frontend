import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2, Loader2, ArrowLeft, CheckCircle2, MapPin, Info } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';

export default function BookAppointment() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [isLoadingFacilities, setIsLoadingFacilities] = useState(true);
  const [fallbackState, setFallbackState] = useState<string | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<any>(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const standardSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00'];

  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const patientState = currentUser?.state;
  const patientCity = currentUser?.city;

  useEffect(() => {
    const fetchFacilities = async () => {
      setIsLoadingFacilities(true);
      setFallbackState(null);
      try {
        const params = new URLSearchParams();
        if (patientState) params.set('state', patientState);
        if (patientCity) params.set('city', patientCity);
        const qs = params.toString();

        const res = await axiosClient.get(`/facilities${qs ? `?${qs}` : ''}`);
        const data = res.data;

        setFacilities(data.facilities || []);
        if (data.fallback === 'state') {
          setFallbackState(patientState || 'your state');
        }
      } catch (error) {
        toast.error('Failed to load facilities');
      } finally {
        setIsLoadingFacilities(false);
      }
    };
    fetchFacilities();
  }, [patientState, patientCity]);

  const handleSelectFacility = (facility: any) => {
    setSelectedFacility(facility);
    setStep(2);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!time || !date) return toast.error('Please select a date and time');
    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${date}T${time}:00`).toISOString();
      await axiosClient.post('/appointments', {
        facilityId: selectedFacility._id,
        scheduledAt,
        reason,
      });
      toast.success('Appointment requested! The facility will assign a doctor shortly.');
      navigate('/patient/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to book');
    } finally {
      setIsBooking(false);
    }
  };

  const tomorrowISO = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => (step > 1 ? setStep(1) : navigate(-1))}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Book Appointment</h1>
          <p className="text-sm text-gray-500">Step {step} of 2</p>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <Building2 size={20} /> Select a Facility
            </h2>
            {(patientState || patientCity) && !fallbackState && (
              <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full flex items-center gap-1">
                <MapPin size={12} />
                Facilities in {patientCity ? `${patientCity}, ` : ''}
                {patientState || 'your area'}
              </span>
            )}
          </div>

          {/* Fallback notice */}
          {fallbackState && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3 text-sm">
              <Info size={16} className="mt-0.5 shrink-0" />
              <div>
                No facilities found in{' '}
                <strong>{patientCity || 'your city'}</strong>.
                Showing facilities across <strong>{fallbackState}</strong> instead.
              </div>
            </div>
          )}

          {isLoadingFacilities ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="animate-spin text-mamacare-dark" />
            </div>
          ) : facilities.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center">
              <Building2 size={40} className="mx-auto text-gray-300 mb-3" />
              <h3 className="font-semibold text-gray-700">No facilities found nearby</h3>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                We couldn't find any registered healthcare facilities in{' '}
                <strong>
                  {patientCity || 'your city'}, {patientState || 'your state'}
                </strong>
                .
              </p>
              <p className="text-xs text-gray-400">
                You can update your location in{' '}
                <Link
                  to="/patient/profile"
                  className="text-mamacare-dark font-semibold underline"
                >
                  My Profile
                </Link>{' '}
                or contact support.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {facilities.map((f) => (
                <div
                  key={f._id}
                  onClick={() => handleSelectFacility(f)}
                  className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-mamacare-dark hover:shadow-md cursor-pointer transition-all flex justify-between items-center group"
                >
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-mamacare-dark">
                      {f.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {f.address?.city}, {f.address?.state}
                    </p>
                  </div>
                  <CheckCircle2
                    size={24}
                    className="text-gray-200 group-hover:text-mamacare-dark transition-colors"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <form
          onSubmit={handleBook}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6"
        >
          <div className="bg-[#f0f7f5] p-4 rounded-xl flex items-center gap-4 text-sm">
            <div>
              <span className="text-gray-500 block text-xs">Facility</span>
              <strong className="text-gray-800">{selectedFacility?.name}</strong>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Select Date</label>
            <input
              type="date"
              value={date}
              min={tomorrowISO}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-mamacare-dark"
              required
            />
          </div>

          {date && (
            <div>
              <label className="block text-sm font-medium mb-2">Available Slots</label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {standardSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTime(slot)}
                    className={`py-2 text-sm font-medium rounded-lg border ${
                      time === slot
                        ? 'bg-mamacare-dark text-white border-mamacare-dark'
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Reason for Visit</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-mamacare-dark"
              rows={3}
              placeholder="Briefly describe your symptoms..."
              required
            />
          </div>

          <button
            type="submit"
            disabled={isBooking || !time}
            className="w-full bg-mamacare-dark text-white py-3 rounded-lg font-semibold disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {isBooking ? <Loader2 className="animate-spin" size={18} /> : 'Send Booking Request'}
          </button>
        </form>
      )}
    </div>
  );
}