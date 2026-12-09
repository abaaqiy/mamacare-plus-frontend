import { useState, useEffect } from 'react';
import { FileText, Loader2, Heart, Activity, Calendar } from 'lucide-react';
import { getMyRecords } from '../../api/records';

export default function HealthRecords() {
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const data = await getMyRecords();
        setRecords(data.records || []);
      } catch (error) { console.error(error); } finally { setIsLoading(false); }
    };
    fetchRecords();
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Health Records</h1>
        <p className="text-xs md:text-sm text-gray-500 mt-1">View your clinical history and vitals.</p>
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-mamacare-dark" size={32} /></div>
      ) : records.length === 0 ? (
        <div className="bg-white p-12 text-center text-gray-500 rounded-2xl border border-gray-100 text-sm">No health records found yet.</div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record._id} className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4 border-b border-gray-50 pb-4">
                <div>
                  <h3 className="font-bold text-sm md:text-base text-gray-800">Dr. {record.healthcareWorker?.user?.fullName || 'Doctor'}</h3>
                  <p className="text-xs md:text-sm text-gray-500">{new Date(record.createdAt).toLocaleDateString()}</p>
                </div>
                <FileText className="text-gray-300" size={20} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4">
                <div className="bg-red-50 p-2 md:p-3 rounded-lg">
                  <p className="text-[10px] md:text-xs text-red-500 font-semibold mb-1 flex items-center gap-1"><Activity size={12} /> Blood Pressure</p>
                  <p className="font-bold text-sm md:text-base text-gray-800">{record.bloodPressure || '-'}</p>
                </div>
                <div className="bg-blue-50 p-2 md:p-3 rounded-lg">
                  <p className="text-[10px] md:text-xs text-blue-500 font-semibold mb-1">Weight</p>
                  <p className="font-bold text-sm md:text-base text-gray-800">{record.weight ? `${record.weight} kg` : '-'}</p>
                </div>
                <div className="bg-orange-50 p-2 md:p-3 rounded-lg">
                  <p className="text-[10px] md:text-xs text-orange-500 font-semibold mb-1">Temperature</p>
                  <p className="font-bold text-sm md:text-base text-gray-800">{record.temperature ? `${record.temperature} °C` : '-'}</p>
                </div>
                <div className="bg-pink-50 p-2 md:p-3 rounded-lg">
                  <p className="text-[10px] md:text-xs text-pink-500 font-semibold mb-1 flex items-center gap-1"><Heart size={12} /> Fetal HR</p>
                  <p className="font-bold text-sm md:text-base text-gray-800">{record.fetalHeartRate ? `${record.fetalHeartRate} bpm` : '-'}</p>
                </div>
              </div>

              <div className="mb-2">
                <p className="text-xs md:text-sm font-semibold text-gray-700">Notes:</p>
                <p className="text-xs md:text-sm text-gray-600">{record.clinicalNotes || 'No notes provided.'}</p>
              </div>

              {record.nextVisitDate && (
                <div className="bg-gray-50 p-2 md:p-3 rounded-lg flex items-center gap-2 mt-3 w-fit">
                  <Calendar size={14} className="text-gray-400" />
                  <p className="text-xs md:text-sm font-medium text-gray-700">Next Visit: {new Date(record.nextVisitDate).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}