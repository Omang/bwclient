import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Canvas } from '@react-three/fiber';
import { Stars, OrbitControls } from '@react-three/drei';
import { GoogleLogin } from '@react-oauth/google';

const customMarker = new L.Icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

function LocationPicker({ position, setPosition }) {
  useMapEvents({ click(e) { setPosition([e.latlng.lat, e.latlng.lng]); } });
  return position ? <Marker position={position} icon={customMarker}></Marker> : null;
}

function AnimatedBackground() {
  return (
    <div className="fixed inset-0 z-[-1] bg-slate-900">
      <Canvas camera={{ position: [0, 0, 1] }}>
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <OrbitControls autoRotate autoRotateSpeed={0.5} enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  );
}

// Extracted UI Components to prevent React input focus loss
const GlassCard = ({ children, className = "", onClick }) => (
  <div onClick={onClick} className={`bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-6 md:p-8 ${className}`}>
    {children}
  </div>
);

const Input = (props) => <input className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-400 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" {...props} />;
const Select = (props) => <select className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" {...props}>{props.children}</select>;
const Button = ({ children, primary, className = "", ...props }) => (
  <button className={`px-6 py-3 rounded-lg font-semibold transition-all duration-300 ${primary ? 'bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'} ${className}`} {...props}>
    {children}
  </button>
);

const calculateAvgRating = (recommendations = []) => {
  if (recommendations.length === 0) return 0;
  const total = recommendations.reduce((acc, curr) => acc + curr.rating, 0);
  return (total / recommendations.length).toFixed(1);
};

function App() {
  const [providers, setProviders] = useState([]);
  const [myProviders, setMyProviders] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState(null);
  
  // Views: 'home', 'login', 'registerUser', 'registerBusiness', 'dashboard', 'editBusiness', 'providerDetails'
  const [view, setView] = useState('home'); 
  
  const [user, setUser] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authRole, setAuthRole] = useState('both');
  
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [facebook, setFacebook] = useState('');
  const [avatar, setAvatar] = useState('');
  const [position, setPosition] = useState([-24.6282, 25.9231]); 

  const [keyword, setKeyword] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const DEFAULT_RADIUS = 20000; 

  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const fetchProviders = async (query = '') => {
    try {
      const res = await fetch(`http://localhost:5000/providers${query}`);
      const data = await res.json();
      setProviders(data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchProviders();
    const storedUser = localStorage.getItem('motswana_user');
    if(storedUser) setUser(JSON.parse(storedUser));

    // Simple routing to catch reset password link from email
    if (window.location.pathname.startsWith('/reset-password/')) {
      setResetToken(window.location.pathname.split('/').pop());
      setView('resetPassword');
    }
  }, []);

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword, role: authRole })
      });
      const data = await res.json();
      if(res.ok) { alert("Account Created! Please log in."); setView('login'); }
      else alert(data.message || data.error);
    } catch (err) { console.error(err); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });
      const data = await res.json();
      if(res.ok) {
        const sessionData = { token: data.token, ...data.user };
        setUser(sessionData);
        localStorage.setItem('motswana_user', JSON.stringify(sessionData));
        setAuthEmail(''); setAuthPassword('');
        setView('home');
      } else alert(data.message || "Login failed");
    } catch (err) { console.error(err); }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await fetch('http://localhost:5000/auth/google', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: credentialResponse.credential, role: authRole })
      });
      const data = await res.json();
      if(res.ok) {
        const sessionData = { token: data.token, ...data.user };
        setUser(sessionData);
        localStorage.setItem('motswana_user', JSON.stringify(sessionData));
        setView('home');
      } else alert(data.error);
    } catch (err) { console.error(err); }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/auth/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail })
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) { console.error(err); }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/auth/reset-password/${resetToken}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      });
      const data = await res.json();
      alert(data.message);
      if(res.ok) {
        setView('login');
        window.history.pushState({}, '', '/');
      }
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => { setUser(null); localStorage.removeItem('motswana_user'); setView('home'); };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          if (width > height) { if (width > 300) { height *= 300 / width; width = 300; } } 
          else { if (height > 300) { width *= 300 / height; height = 300; } }
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          setAvatar(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setName(''); setCategory(''); setDescription(''); setWhatsapp(''); setFacebook(''); setAvatar('');
    setPosition([-24.6282, 25.9231]);
  };

  const handleAddProvider = async (e) => {
    e.preventDefault();
    if (!user) return alert("You must be logged in.");
    try {
      await fetch('http://localhost:5000/providers/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id, name, category, description, avatarUrl: avatar,
          whatsappNumber: whatsapp, facebookLink: facebook, is_available: true,
          lng: position[1], lat: position[0] 
        }),
      });
      resetForm();
      alert('Business Profile Registered!');
      setView('dashboard'); openDashboard();
    } catch (err) { console.error(err); }
  };

  const handleEditProvider = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://localhost:5000/providers/update/${selectedProvider._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, description, whatsappNumber: whatsapp, facebookLink: facebook })
      });
      alert('Business Profile Updated!');
      openDashboard();
    } catch (err) { console.error(err); }
  };

  const toggleAvailability = async (id, fromDashboard = false) => {
    try { 
      await fetch(`http://localhost:5000/providers/toggle/${id}`, { method: 'PATCH' }); 
      if(fromDashboard) openDashboard(); else fetchProviders();
    } catch (err) { console.error(err); }
  };

  const handleSmartSearch = (e) => {
    e.preventDefault();
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchProviders(`?lng=${pos.coords.longitude}&lat=${pos.coords.latitude}&distance=${DEFAULT_RADIUS}&keyword=${encodeURIComponent(keyword)}`);
          setIsLocating(false);
        },
        () => { fetchProviders(`?keyword=${encodeURIComponent(keyword)}`); setIsLocating(false); }
      );
    } else {
      fetchProviders(`?keyword=${encodeURIComponent(keyword)}`); setIsLocating(false);
    }
  };

  const openDashboard = async () => {
    if (!user) return;
    try {
      const res = await fetch(`http://localhost:5000/providers/user/${user.id}`);
      const data = await res.json();
      setMyProviders(data);
      setView('dashboard');
    } catch (err) { console.error(err); }
  };

  const openEditBusiness = (provider) => {
    setSelectedProvider(provider);
    setName(provider.name); setCategory(provider.category); setDescription(provider.description || '');
    setWhatsapp(provider.whatsappNumber || ''); setFacebook(provider.facebookLink || '');
    // position and avatar omitted for simplicity in edit, can be added later
    setView('editBusiness');
  };

  const viewProviderDetails = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/providers/profile/${id}`);
      const data = await res.json();
      setSelectedProvider(data);
      setView('providerDetails');
    } catch (err) { console.error(err); }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if(!user) return alert("Please login to leave a review.");
    try {
      const res = await fetch(`http://localhost:5000/providers/${selectedProvider._id}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewerName: user.email, rating: reviewRating, text: reviewText })
      });
      const data = await res.json();
      setSelectedProvider(data); // update with new review
      setReviewText(''); setReviewRating(5);
    } catch (err) { console.error(err); }
  };


  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-blue-500/30 pb-20">
      <AnimatedBackground />

      <nav className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex justify-between items-center">
        <div className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300 cursor-pointer" onClick={() => { fetchProviders(); setView('home'); }}>
          MotswanaMarket
        </div>
        <div className="flex items-center gap-4">
          {!user ? (
            <>
              <button className="text-slate-300 hover:text-white font-medium" onClick={() => setView('login')}>Login</button>
              <button className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-full font-medium" onClick={() => setView('registerUser')}>Register</button>
            </>
          ) : (
            <>
              <span className="hidden md:inline text-slate-400 text-sm">Hi, {user.email}</span>
              {(user.role === 'provider' || user.role === 'both') && (
                <button className="text-cyan-400 hover:text-cyan-300 font-medium" onClick={openDashboard}>My Dashboard</button>
              )}
              <button className="text-slate-400 hover:text-white text-sm" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8 relative z-10">
        
        {view === 'home' && (
          <div className="space-y-16">
            <div className="text-center space-y-8 mt-10">
              <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white drop-shadow-lg">
                Find Local <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Professionals</span>
              </h1>
              <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto">
                Instantly connect with plumbers, developers, electricians, and more near your location in Botswana.
              </p>
              
              <GlassCard className="max-w-3xl mx-auto p-4 md:p-4 mt-8 flex flex-col md:flex-row gap-3">
                <form onSubmit={handleSmartSearch} className="flex-1 flex flex-col md:flex-row gap-3 w-full">
                  <div className="flex-1 relative">
                    <input 
                      type="text" placeholder="What service do you need?" value={keyword} onChange={e => setKeyword(e.target.value)}
                      className="w-full bg-slate-900/60 border border-slate-700 text-white rounded-xl px-4 py-4 focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all text-lg"
                    />
                  </div>
                  <Button primary type="submit" disabled={isLocating} className="py-4 text-lg">
                    {isLocating ? 'Locating...' : 'Search Near Me'}
                  </Button>
                </form>
              </GlassCard>
            </div>

            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2"><span className="text-cyan-400">⚡</span> Active Businesses Nearby</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {providers.length === 0 ? (
                  <GlassCard className="col-span-full text-center py-16">
                    <h3 className="text-xl text-white font-semibold">No providers found</h3>
                  </GlassCard>
                ) : (
                  providers.slice(0, 12).map(p => (
                    <GlassCard key={p._id} onClick={() => viewProviderDetails(p._id)} className="flex flex-col hover:-translate-y-2 hover:border-cyan-500/50 hover:shadow-[0_10px_30px_rgba(6,182,212,0.15)] transition-all cursor-pointer group">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-4">
                          {p.avatarUrl ? (
                            <img src={p.avatarUrl} alt={p.name} className="w-16 h-16 rounded-full object-cover border-2 border-slate-700 group-hover:border-cyan-500" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-2xl group-hover:border-cyan-500">🏢</div>
                          )}
                          <div>
                            <h3 className="text-xl font-bold text-white">{p.name}</h3>
                            <span className="inline-block px-3 py-1 bg-blue-500/10 text-blue-400 text-xs font-bold uppercase tracking-wider rounded-full mt-1 border border-blue-500/20">{p.category}</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-yellow-400 font-bold text-lg">⭐ {calculateAvgRating(p.recommendations)}</span>
                          <span className="text-xs text-slate-500">{p.recommendations.length} Reviews</span>
                        </div>
                      </div>
                      
                      {p.description && <p className="text-slate-400 text-sm mb-6 line-clamp-2 flex-1">{p.description}</p>}
                      
                      <div className="mt-auto pt-4 border-t border-slate-700/50 flex justify-between items-center">
                        <div className={`flex items-center gap-2 text-sm font-semibold ${p.is_available ? 'text-emerald-400' : 'text-rose-400'}`}>
                          <span className={`relative inline-flex rounded-full h-3 w-3 ${p.is_available ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                          {p.is_available ? 'Available' : 'Offline'}
                        </div>
                        <span className="text-xs text-slate-500">{p.views} Views</span>
                      </div>
                    </GlassCard>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {view === 'providerDetails' && selectedProvider && (
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            <button onClick={() => setView('home')} className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-2">← Back to Search</button>
            <GlassCard className="flex flex-col md:flex-row gap-8 items-start">
              {selectedProvider.avatarUrl ? (
                <img src={selectedProvider.avatarUrl} alt="Logo" className="w-32 h-32 rounded-2xl object-cover border-4 border-cyan-500/30" />
              ) : (
                <div className="w-32 h-32 rounded-2xl bg-slate-800 border-4 border-cyan-500/30 flex items-center justify-center text-5xl">🏢</div>
              )}
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-4xl font-black text-white mb-2">{selectedProvider.name}</h1>
                    <span className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 text-sm font-bold uppercase rounded-full mb-4 border border-blue-500/30">{selectedProvider.category}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl text-yellow-400 font-black">⭐ {calculateAvgRating(selectedProvider.recommendations)}</div>
                    <div className="text-sm text-slate-400">{selectedProvider.recommendations.length} Recommendations</div>
                    <div className="text-sm text-slate-500 mt-1">👁️ {selectedProvider.views} Profile Views</div>
                  </div>
                </div>
                <p className="text-slate-300 text-lg leading-relaxed mb-6">{selectedProvider.description || "No description provided."}</p>
                <div className="flex gap-4">
                  {selectedProvider.whatsappNumber && <a href={`https://wa.me/${selectedProvider.whatsappNumber}`} target="_blank" rel="noreferrer" className="bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] border border-[#25D366]/50 px-6 py-2 rounded-lg font-bold">WhatsApp</a>}
                  {selectedProvider.facebookLink && <a href={selectedProvider.facebookLink} target="_blank" rel="noreferrer" className="bg-[#1877F2]/20 hover:bg-[#1877F2]/30 text-[#1877F2] border border-[#1877F2]/50 px-6 py-2 rounded-lg font-bold">Facebook</a>}
                </div>
              </div>
            </GlassCard>

            <div className="grid md:grid-cols-2 gap-8">
              <GlassCard>
                <h3 className="text-2xl font-bold text-white mb-6">Recommendations</h3>
                <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                  {selectedProvider.recommendations.length === 0 ? <p className="text-slate-500">No reviews yet. Be the first!</p> : 
                    selectedProvider.recommendations.map((r, i) => (
                      <div key={i} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                        <div className="flex justify-between mb-2">
                          <span className="font-bold text-cyan-400">{r.reviewerName}</span>
                          <span className="text-yellow-400">{'⭐'.repeat(r.rating)}</span>
                        </div>
                        <p className="text-slate-300 text-sm">{r.text}</p>
                      </div>
                    ))
                  }
                </div>
                {user && user.id !== selectedProvider.userId ? (
                  <form onSubmit={submitReview} className="mt-6 pt-6 border-t border-slate-700">
                    <h4 className="font-bold text-white mb-3">Leave a Review</h4>
                    <div className="flex items-center gap-4 mb-3">
                      <span className="text-slate-400 text-sm">Rating:</span>
                      <Select value={reviewRating} onChange={e => setReviewRating(Number(e.target.value))} style={{width: '100px'}}>
                        <option value={5}>5 Stars</option><option value={4}>4 Stars</option><option value={3}>3 Stars</option><option value={2}>2 Stars</option><option value={1}>1 Star</option>
                      </Select>
                    </div>
                    <textarea className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 mb-3" rows="3" placeholder="Share your experience..." required value={reviewText} onChange={e => setReviewText(e.target.value)}></textarea>
                    <Button primary type="submit" className="w-full">Submit Review</Button>
                  </form>
                ) : user && user.id === selectedProvider.userId ? (
                  <p className="mt-6 pt-6 border-t border-slate-700 text-center text-slate-500 italic">You cannot leave a review on your own business profile.</p>
                ) : null}
              </GlassCard>

              {selectedProvider.location && selectedProvider.location.coordinates && (
                <GlassCard className="flex flex-col">
                  <h3 className="text-2xl font-bold text-white mb-6">Location</h3>
                  <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 min-h-[300px]">
                    <MapContainer center={[selectedProvider.location.coordinates[1], selectedProvider.location.coordinates[0]]} zoom={13} style={{ height: '100%', width: '100%' }}>
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker position={[selectedProvider.location.coordinates[1], selectedProvider.location.coordinates[0]]} icon={customMarker} />
                    </MapContainer>
                  </div>
                </GlassCard>
              )}
            </div>
          </div>
        )}

        {view === 'dashboard' && (
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-4xl font-black text-white">Owner Dashboard</h2>
                <p className="text-slate-400 mt-2">Manage your businesses and track performance.</p>
              </div>
              <Button primary onClick={() => { resetForm(); setView('registerBusiness'); }}>+ New Profile</Button>
            </div>
            
            <div className="grid gap-6">
              {myProviders.length === 0 ? (
                <GlassCard><p className="text-slate-400">You don't have any business profiles yet.</p></GlassCard>
              ) : (
                myProviders.map(p => (
                  <GlassCard key={p._id} className="flex flex-col md:flex-row gap-6 items-center">
                    {p.avatarUrl ? <img src={p.avatarUrl} alt="Logo" className="w-20 h-20 rounded-full border-2 border-cyan-500" /> : <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-cyan-500 flex justify-center items-center text-3xl">🏢</div>}
                    <div className="flex-1 text-center md:text-left">
                      <h3 className="text-2xl font-bold text-white">{p.name}</h3>
                      <p className="text-cyan-400 font-medium">{p.category}</p>
                    </div>
                    <div className="flex gap-6 text-center">
                      <div><div className="text-3xl font-black text-white">{p.views}</div><div className="text-xs text-slate-500 uppercase tracking-widest">Views</div></div>
                      <div><div className="text-3xl font-black text-yellow-400">{calculateAvgRating(p.recommendations)}</div><div className="text-xs text-slate-500 uppercase tracking-widest">Avg Rating</div></div>
                      <div><div className="text-3xl font-black text-blue-400">{p.recommendations.length}</div><div className="text-xs text-slate-500 uppercase tracking-widest">Reviews</div></div>
                    </div>
                    <div className="flex flex-col gap-3 ml-4">
                      <button onClick={() => toggleAvailability(p._id, true)} className={`px-4 py-2 rounded-lg font-bold text-sm border transition-all ${p.is_available ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' : 'bg-rose-500/20 text-rose-400 border-rose-500/50'}`}>
                        {p.is_available ? 'Set Offline' : 'Set Available'}
                      </button>
                      <button onClick={() => openEditBusiness(p)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold border border-slate-600 transition-all">Edit Profile</button>
                      <button onClick={() => viewProviderDetails(p._id)} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold border border-blue-500 transition-all">View Insights & Profile</button>
                    </div>
                  </GlassCard>
                ))
              )}
            </div>
          </div>
        )}

        {/* AUTH VIEWS */}
        {(view === 'registerUser' || view === 'login') && (
          <div className="flex justify-center items-center py-20">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-8">{view === 'registerUser' ? 'Create Account' : 'Welcome Back'}</h2>
              
              <div className="flex justify-center w-full mb-6">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => alert('Google Login Failed')}
                  theme="filled_black"
                  size="large"
                  text="continue_with"
                  width="100%"
                />
              </div>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px bg-slate-700 flex-1"></div>
                <span className="text-slate-500 text-sm">OR</span>
                <div className="h-px bg-slate-700 flex-1"></div>
              </div>

              <form onSubmit={view === 'registerUser' ? handleRegisterUser : handleLogin} className="space-y-5">
                <div><label className="block text-sm font-medium text-slate-400 mb-2">Email Address</label><Input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} /></div>
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="block text-sm font-medium text-slate-400">Password</label>
                    {view === 'login' && <button type="button" onClick={() => setView('forgotPassword')} className="text-xs text-cyan-400 hover:text-cyan-300">Forgot password?</button>}
                  </div>
                  <Input type="password" required value={authPassword} onChange={e => setAuthPassword(e.target.value)} />
                </div>
                {view === 'registerUser' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">I want to:</label>
                    <Select value={authRole} onChange={e => setAuthRole(e.target.value)}>
                      <option value="client">Find Professionals (Client)</option><option value="provider">Offer Services (Provider)</option><option value="both">Both</option>
                    </Select>
                  </div>
                )}
                <Button primary type="submit" className="w-full mt-4">{view === 'registerUser' ? 'Sign Up' : 'Login'}</Button>
              </form>
            </GlassCard>
          </div>
        )}

        {view === 'forgotPassword' && (
          <div className="flex justify-center items-center py-20">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-4">Reset Password</h2>
              <p className="text-slate-400 text-center mb-8">Enter your email and we'll send you a link to reset your password.</p>
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <div><label className="block text-sm font-medium text-slate-400 mb-2">Email Address</label><Input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} /></div>
                <Button primary type="submit" className="w-full">Send Reset Link</Button>
                <div className="text-center mt-4"><button type="button" onClick={() => setView('login')} className="text-cyan-400 hover:text-cyan-300 text-sm">← Back to Login</button></div>
              </form>
            </GlassCard>
          </div>
        )}

        {view === 'resetPassword' && (
          <div className="flex justify-center items-center py-20">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-8">Create New Password</h2>
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div><label className="block text-sm font-medium text-slate-400 mb-2">New Password</label><Input type="password" required value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
                <Button primary type="submit" className="w-full">Save New Password</Button>
              </form>
            </GlassCard>
          </div>
        )}

        {(view === 'registerBusiness' || view === 'editBusiness') && user && (
          <div className="max-w-5xl mx-auto py-10">
            <GlassCard>
              <div className="text-center mb-10">
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">{view === 'editBusiness' ? 'Edit Business Profile' : 'Create Business Profile'}</h2>
              </div>
              
              <div className="grid md:grid-cols-2 gap-10">
                <form onSubmit={view === 'editBusiness' ? handleEditProvider : handleAddProvider} className="space-y-5">
                  <div><label className="block text-sm font-medium text-slate-400 mb-2">Business Name</label><Input type="text" value={name} onChange={e => setName(e.target.value)} required /></div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Category (Profession)</label>
                    <Select value={category} onChange={e => setCategory(e.target.value)} required>
                      <option value="" disabled>Select your profession...</option>
                      <option value="Plumber">Plumber</option><option value="Electrician">Electrician</option><option value="Carpenter">Carpenter</option><option value="Web Developer">Web Developer</option><option value="Other">Other</option>
                    </Select>
                  </div>
                  <div><label className="block text-sm font-medium text-slate-400 mb-2">Description</label><textarea className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-lg px-4 py-3" value={description} onChange={e => setDescription(e.target.value)} rows="4"></textarea></div>
                  
                  {view !== 'editBusiness' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Logo</label>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="block w-full text-sm text-slate-400" />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-sm font-medium text-slate-400 mb-2">WhatsApp</label><Input type="text" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} /></div>
                    <div><label className="block text-sm font-medium text-slate-400 mb-2">Facebook</label><Input type="text" value={facebook} onChange={e => setFacebook(e.target.value)} /></div>
                  </div>
                  
                  <div className="pt-4 flex gap-4">
                    <Button primary type="submit" className="flex-1">{view === 'editBusiness' ? 'Save Changes' : 'Publish Profile'}</Button>
                    <Button type="button" onClick={() => view === 'editBusiness' ? openDashboard() : setView('home')}>Cancel</Button>
                  </div>
                </form>

                {view !== 'editBusiness' && (
                  <div className="flex flex-col">
                    <label className="block text-sm font-medium text-slate-400 mb-2">Map Location</label>
                    <div className="flex-1 min-h-[400px] w-full rounded-xl overflow-hidden border border-slate-700 relative z-0">
                      <MapContainer center={[-24.6282, 25.9231]} zoom={12} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <LocationPicker position={position} setPosition={setPosition} />
                      </MapContainer>
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
