import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/contexts';
import { Link } from 'react-router-dom';
import { MapPin, Search, Navigation } from 'lucide-react';

const Hospitals = () => {
  const { api, user } = useContext(AuthContext);
  const [hospitals, setHospitals] = useState([]);
  const [locationError, setLocationError] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [doctors, setDoctors] = useState([]);
  
  const [bookingDoc, setBookingDoc] = useState(null);
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    const fetchFallbackHospitals = async () => {
      try {
        const res = await api.get('/hospitals');
        setHospitals(res.data);
      } catch (err) {
        console.error(err);
        setLocationError('Unable to load hospitals. Check the server and try again.');
      }
    };
    // Attempt Geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await api.get(`/hospitals/nearby?lat=${latitude}&lng=${longitude}&distance=500000`);
            setHospitals(res.data);
          } catch (err) {
            console.error(err);
            fetchFallbackHospitals();
          }
        },
        (error) => {
          console.warn('Geolocation blocked or failed', error);
          setLocationError('Please enable location access to find nearby hospitals, showing all available instead.');
          fetchFallbackHospitals();
        }
      );
    } else {
      fetchFallbackHospitals();
    }
  }, [api]);

  const handleSelectHospital = async (hospital) => {
    setSelectedHospital(hospital);
    setDoctors([]);
    try {
      const res = await api.get(`/hospitals/${hospital._id}/doctors`);
      setDoctors(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      await api.post('/appointments', { doctorId: bookingDoc._id, date: new Date(date).toISOString(), notes });
      alert('Appointment request submitted successfully!');
      setBookingDoc(null);
      setDate('');
      setNotes('');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.msg || 'Failed to book appointment. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-5 px-4 sm:px-6 lg:px-8 min-h-screen">
      <Link className="inline-block py-3 font-bold text-blue-700 dark:text-blue-300" to={user ? '/dashboard/' + user.role.toLowerCase() : '/'}>← {user ? 'Dashboard' : 'Home'}</Link>
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex justify-center items-center gap-3">
          <MapPin className="text-purple-600 w-10 h-10" /> Nearby Hospitals
        </h1>
        <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">Find specialized doctors at authorized medical facilities near you.</p>
        {locationError && <p className="text-sm text-yellow-600 mt-2 bg-yellow-50 p-2 rounded inline-block">{locationError}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Hospital List */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-xl font-bold border-b pb-2">Facilities</h2>
          {hospitals.length === 0 && <p className="text-slate-500">No hospitals found nearby.</p>}
          <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2">
            {hospitals.map(h => (
              <div 
                key={h._id} 
                onClick={() => handleSelectHospital(h)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer ${selectedHospital?._id === h._id ? 'border-purple-600 bg-purple-50 shadow-md ring-1 ring-purple-600' : 'border-slate-200 bg-white hover:border-purple-300 hover:shadow-sm'}`}
              >
                <div className="flex justify-between items-start">
                   <h3 className="font-bold text-slate-900 text-lg leading-tight">{h.name}</h3>
                   {selectedHospital?._id === h._id && <Navigation className="text-purple-600 w-5 h-5" />}
                </div>
                <p className="text-sm text-slate-500 mt-2">{h.address}</p>
                <p className="text-sm text-slate-500 mt-1 font-medium">{h.city}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Doctors List for Selected Hospital */}
        <div className="lg:col-span-2">
          {selectedHospital ? (
            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm h-full">
               <h2 className="text-3xl font-bold text-slate-900 mb-6 border-b pb-4">
                 Doctors at {selectedHospital.name}
               </h2>
               {doctors.length === 0 ? (
                 <div className="text-center py-12">
                   <Search className="mx-auto h-12 w-12 text-slate-300" />
                   <p className="mt-4 text-slate-500 text-lg">No verified doctors registered here yet.</p>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   {doctors.map(doc => (
                     <div key={doc._id} className="p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:shadow-md transition-shadow">
                       <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg mb-4">
                         {doc.name.charAt(0)}
                       </div>
                       <h3 className="font-bold text-xl text-slate-800">{doc.name}</h3>
                       <p className="text-blue-600 font-medium my-1">{doc.specialty || 'General Practitioner'}</p>
                       <p className="text-sm text-slate-500">{doc.experience ? `${doc.experience} years experience` : 'Experience details unavailable'}</p>
                       {!user ? <Link to="/login?role=PATIENT" className="inline-block mt-4 text-blue-700 font-semibold">Sign in to book</Link> : user.role === 'PATIENT' && <button onClick={() => setBookingDoc(doc)} className="mt-6 w-full py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-colors">
                         Request Appointment
                       </button>}
                     </div>
                   ))}
                 </div>
               )}
            </div>
          ) : (
            <div className="bg-slate-50 rounded-3xl p-12 border border-slate-200 border-dashed h-full flex flex-col items-center justify-center text-center">
              <MapPin className="w-16 h-16 text-slate-300 mb-4" />
              <h2 className="text-2xl font-bold text-slate-600">Select a Hospital</h2>
              <p className="text-slate-500 mt-2">Choose a facility from the list to view its available doctors and book appointments.</p>
            </div>
          )}
        </div>
        
      </div>

      {bookingDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
           <div className="bg-white text-slate-900 rounded-2xl p-6 max-w-sm w-full dark:bg-slate-800">
             <h3 className="text-xl font-bold mb-4 dark:text-white">Book Appt with Dr. {bookingDoc.name}</h3>
             <form onSubmit={submitBooking} className="space-y-4">
               <div>
                 <label className="block text-sm font-medium dark:text-slate-200">Date & Time</label>
                 <input type="datetime-local" required className="w-full mt-1 p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" value={date} onChange={e=>setDate(e.target.value)} />
               </div>
               <div>
                 <label className="block text-sm font-medium dark:text-slate-200">Symptoms / Notes</label>
                 <textarea className="w-full mt-1 p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white h-24" value={notes} onChange={e=>setNotes(e.target.value)}></textarea>
               </div>
               <div className="flex gap-2">
                 <button type="button" onClick={()=>setBookingDoc(null)} className="py-2 px-4 rounded-lg bg-slate-200 text-slate-800 hover:bg-slate-300 flex-1">Cancel</button>
                 <button type="submit" disabled={bookingLoading} className="py-2 px-4 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex-1">{bookingLoading ? 'Wait...' : 'Submit'}</button>
               </div>
             </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default Hospitals;
