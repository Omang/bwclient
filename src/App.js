import React, { useState, useEffect, useCallback, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { Canvas } from '@react-three/fiber';
import { Stars, OrbitControls } from '@react-three/drei';
import { GoogleLogin } from '@react-oauth/google';

import { API_BASE, CATEGORIES, DEFAULT_COORDS } from './constants';
import { GlassCard, Input, Select, Button, Badge } from './components/ui';
import ProviderCard from './components/ProviderCard';
import ProviderDetails from './components/ProviderDetails';
import ProviderForm from './components/ProviderForm';
import GigBoard from './components/GigBoard';
import PostGigForm from './components/PostGigForm';
import Dashboard from './components/Dashboard';
import LiveRadarMap from './components/LiveRadarMap';
import EngageModal from './components/EngageModal';
import EngagementWorkspace from './components/EngagementWorkspace';
import NotificationsPanel from './components/NotificationsPanel';

function AnimatedBackground() {
  return (
    <div className="fixed inset-0 z-[-1] bg-slate-900">
      <Canvas camera={{ position: [0, 0, 1] }}>
        <Stars radius={100} depth={50} count={4500} factor={4} saturation={0} fade speed={1} />
        <OrbitControls autoRotate autoRotateSpeed={0.4} enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  );
}

const emptyProviderForm = {
  name: '',
  category: '',
  talentType: 'graduate',
  university: '',
  qualification: '',
  graduationYear: '',
  skills: '',
  hourlyRate: '',
  rateType: 'negotiable',
  availabilityMode: 'immediate',
  workPreference: 'hybrid',
  description: '',
  avatar: '',
  position: DEFAULT_COORDS,
  capstoneProjects: [],
  servicePackages: []
};

function App() {
  const [providers, setProviders] = useState([]);
  const [gigs, setGigs] = useState([]);
  const [myProviders, setMyProviders] = useState([]);
  const [myPostedGigs, setMyPostedGigs] = useState([]);
  const [myAppliedGigs, setMyAppliedGigs] = useState([]);
  const [engagements, setEngagements] = useState([]);
  const [selectedEngagementId, setSelectedEngagementId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [engageModalState, setEngageModalState] = useState({
    isOpen: false,
    provider: null,
    prefillPackage: null,
    prefillGig: null
  });
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedGig, setSelectedGig] = useState(null);

  // Views: 'home', 'gigs', 'postGig', 'login', 'registerUser', 'forgotPassword', 'resetPassword',
  //        'registerBusiness', 'editBusiness', 'dashboard', 'providerDetails', 'engagements', 'notifications'
  const [view, setView] = useState('home');

  const [user, setUser] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authRole, setAuthRole] = useState('both');

  const [providerForm, setProviderForm] = useState(emptyProviderForm);

  // Search & Discovery filters
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [talentFilter, setTalentFilter] = useState('all');
  const [workPrefFilter, setWorkPrefFilter] = useState('all');
  const [radiusMeters, setRadiusMeters] = useState('20000');
  const [displayMode, setDisplayMode] = useState('grid'); // 'grid' | 'map'
  const [isLocating, setIsLocating] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(null); // [lat, lng]
  const lastLiveSyncRef = useRef(0);
  const lastEngagementGpsRef = useRef(0);

  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const fetchProviders = useCallback(async (query = '') => {
    try {
      const res = await fetch(`${API_BASE}/providers${query}`);
      const data = await res.json();
      setProviders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchGigs = useCallback(async (query = '') => {
    try {
      const res = await fetch(`${API_BASE}/gigs${query}`);
      const data = await res.json();
      setGigs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadUserWorkspace = useCallback(async (activeUser) => {
    if (!activeUser?.id) return;
    try {
      const [provRes, postedRes, appliedRes, engRes, notifRes] = await Promise.all([
        fetch(`${API_BASE}/providers/user/${activeUser.id}`),
        fetch(`${API_BASE}/gigs/user/${activeUser.id}`),
        fetch(`${API_BASE}/gigs/applied/${activeUser.id}`),
        fetch(`${API_BASE}/engagements/user/${activeUser.id}`),
        fetch(`${API_BASE}/notifications/user/${activeUser.id}`)
      ]);
      const [provData, postedData, appliedData, engData, notifData] = await Promise.all([
        provRes.json(),
        postedRes.json(),
        appliedRes.json(),
        engRes.json(),
        notifRes.json()
      ]);
      setMyProviders(Array.isArray(provData) ? provData : []);
      setMyPostedGigs(Array.isArray(postedData) ? postedData : []);
      setMyAppliedGigs(Array.isArray(appliedData) ? appliedData : []);
      setEngagements(Array.isArray(engData) ? engData : []);
      setNotifications(Array.isArray(notifData?.notifications) ? notifData.notifications : []);
      setUnreadCount(Number(notifData?.unreadCount) || 0);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const refreshCurrentPosition = useCallback((silent = false) => {
    if (!navigator.geolocation) {
      if (!silent) alert('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCurrentPosition([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        if (!silent) alert('Unable to read GPS location. Please enable location permissions in your browser.');
      }
    );
  }, []);

  useEffect(() => {
    fetchProviders();
    fetchGigs();
    refreshCurrentPosition(true);
    const storedUser = localStorage.getItem('motswana_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      loadUserWorkspace(parsed);
    }

    if (window.location.pathname.startsWith('/reset-password/')) {
      setResetToken(window.location.pathname.split('/').pop());
      setView('resetPassword');
    }
  }, [fetchProviders, fetchGigs, loadUserWorkspace, refreshCurrentPosition]);

  // Yango / inDrive-style live GPS watcher while a graduate's profile is Online + Live Tracking
  useEffect(() => {
    const activeLiveProfile = myProviders.find((p) => p.is_available && p.isLiveTracking);
    if (!activeLiveProfile || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentPosition([lat, lng]);

        const now = Date.now();
        if (now - lastLiveSyncRef.current < 15000) return;
        lastLiveSyncRef.current = now;

        try {
          await fetch(`${API_BASE}/providers/${activeLiveProfile._id}/location`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lng, lat, isLiveTracking: true })
          });
          fetchProviders();
        } catch (err) {
          console.error(err);
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [myProviders, fetchProviders]);

  // Poll engagements and notifications while logged in
  useEffect(() => {
    if (!user?.id) return;
    const intervalMs = view === 'engagements' ? 8000 : 15000;
    const timer = setInterval(() => {
      loadUserWorkspace(user);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [user, view, loadUserWorkspace]);

  // Live worker GPS watcher for active engagements (once_off en_route OR ongoing within working hours)
  useEffect(() => {
    if (!user?.id || !navigator.geolocation) return;
    const trackableWorkerEngagements = engagements.filter(
      (eng) =>
        String(eng.workerUserId) === String(user.id) &&
        eng.workMode !== 'remote' &&
        (eng.status === 'en_route' ||
          (eng.status === 'in_progress' &&
            eng.engagementType === 'ongoing' &&
            eng.trackingState?.trackingAllowed))
    );
    if (trackableWorkerEngagements.length === 0) return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentPosition([lat, lng]);

        const now = Date.now();
        if (now - lastEngagementGpsRef.current < 10000) return;
        lastEngagementGpsRef.current = now;

        for (const eng of trackableWorkerEngagements) {
          try {
            await fetch(`${API_BASE}/engagements/${eng._id}/location`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: user.id, lng, lat })
            });
          } catch (err) {
            console.error(err);
          }
        }
        loadUserWorkspace(user);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 8000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [user, engagements, loadUserWorkspace]);

  const buildProviderQuery = (override = {}, geoCoords = null) => {
    const params = new URLSearchParams();
    const kw = override.keyword !== undefined ? override.keyword : keyword;
    const cat = override.category !== undefined ? override.category : categoryFilter;
    const tal = override.talentType !== undefined ? override.talentType : talentFilter;
    const wp = override.workPreference !== undefined ? override.workPreference : workPrefFilter;
    const rad = override.radius !== undefined ? override.radius : radiusMeters;

    if (kw) params.set('keyword', kw);
    if (cat && cat !== 'all') params.set('category', cat);
    if (tal && tal !== 'all') params.set('talentType', tal);
    if (wp && wp !== 'all') params.set('workPreference', wp);
    if (geoCoords && rad !== 'all') {
      params.set('lng', geoCoords.longitude);
      params.set('lat', geoCoords.latitude);
      params.set('distance', rad);
    }
    const qs = params.toString();
    return qs ? `?${qs}` : '';
  };

  const handleSmartSearch = (e) => {
    if (e) e.preventDefault();
    if (radiusMeters === 'all' || !navigator.geolocation) {
      fetchProviders(buildProviderQuery());
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchProviders(buildProviderQuery({}, pos.coords));
        setIsLocating(false);
      },
      () => {
        fetchProviders(buildProviderQuery());
        setIsLocating(false);
      }
    );
  };

  const handleQuickFilter = (nextTalent, nextWorkPref = 'all') => {
    setTalentFilter(nextTalent);
    setWorkPrefFilter(nextWorkPref);
    fetchProviders(buildProviderQuery({ talentType: nextTalent, workPreference: nextWorkPref }));
  };

  // Auth handlers
  const handleRegisterUser = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword, role: authRole })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Account Created! Please log in.');
        setView('login');
      } else {
        alert(data.message || data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });
      const data = await res.json();
      if (res.ok) {
        const sessionData = { token: data.token, ...data.user };
        setUser(sessionData);
        localStorage.setItem('motswana_user', JSON.stringify(sessionData));
        setAuthEmail('');
        setAuthPassword('');
        await loadUserWorkspace(sessionData);
        setView('home');
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: credentialResponse.credential, role: authRole })
      });
      const data = await res.json();
      if (res.ok) {
        const sessionData = { token: data.token, ...data.user };
        setUser(sessionData);
        localStorage.setItem('motswana_user', JSON.stringify(sessionData));
        await loadUserWorkspace(sessionData);
        setView('home');
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail })
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password/${resetToken}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      });
      const data = await res.json();
      alert(data.message);
      if (res.ok) {
        setView('login');
        window.history.pushState({}, '', '/');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setMyProviders([]);
    setMyPostedGigs([]);
    setMyAppliedGigs([]);
    setEngagements([]);
    setNotifications([]);
    setUnreadCount(0);
    setSelectedEngagementId(null);
    localStorage.removeItem('motswana_user');
    setView('home');
  };

  // Profile image upload & resize
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > 300) {
            height *= 300 / width;
            width = 300;
          }
        } else if (height > 300) {
          width *= 300 / height;
          height = 300;
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        setProviderForm((prev) => ({ ...prev, avatar: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleAddProvider = async (e) => {
    e.preventDefault();
    if (!user) return alert('You must be logged in.');
    try {
      const res = await fetch(`${API_BASE}/providers/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          name: providerForm.name,
          category: providerForm.category,
          talentType: providerForm.talentType,
          university: providerForm.university,
          qualification: providerForm.qualification,
          graduationYear: providerForm.graduationYear,
          skills: providerForm.skills,
          hourlyRate: providerForm.hourlyRate,
          rateType: providerForm.rateType,
          availabilityMode: providerForm.availabilityMode,
          workPreference: providerForm.workPreference,
          description: providerForm.description,
          avatarUrl: providerForm.avatar,
          capstoneProjects: providerForm.capstoneProjects,
          servicePackages: providerForm.servicePackages,
          is_available: true,
          lng: providerForm.position[1],
          lat: providerForm.position[0]
        })
      });
      if (res.ok) {
        setProviderForm(emptyProviderForm);
        alert('Freelancer Profile Published!');
        await fetchProviders();
        await openDashboard();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditProvider = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/providers/update/${selectedProvider._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: providerForm.name,
          category: providerForm.category,
          talentType: providerForm.talentType,
          university: providerForm.university,
          qualification: providerForm.qualification,
          graduationYear: providerForm.graduationYear,
          skills: providerForm.skills,
          hourlyRate: providerForm.hourlyRate,
          rateType: providerForm.rateType,
          availabilityMode: providerForm.availabilityMode,
          workPreference: providerForm.workPreference,
          description: providerForm.description,
          avatarUrl: providerForm.avatar || selectedProvider.avatarUrl,
          capstoneProjects: providerForm.capstoneProjects,
          servicePackages: providerForm.servicePackages,
          lng: providerForm.position[1],
          lat: providerForm.position[0]
        })
      });
      if (res.ok) {
        alert('Profile Updated!');
        await fetchProviders();
        await openDashboard();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleAvailability = async (id, fromDashboard = false) => {
    const syncToggle = async (coords) => {
      try {
        await fetch(`${API_BASE}/providers/toggle/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            coords
              ? { lng: coords[1], lat: coords[0], isLiveTracking: true }
              : { isLiveTracking: true }
          )
        });
        await fetchProviders();
        if (fromDashboard || user) await loadUserWorkspace(user);
      } catch (err) {
        console.error(err);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setCurrentPosition(coords);
          syncToggle(coords);
        },
        () => syncToggle(currentPosition)
      );
    } else {
      syncToggle(currentPosition);
    }
  };

  const shareLiveLocation = async (providerId) => {
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentPosition([lat, lng]);
        try {
          await fetch(`${API_BASE}/providers/${providerId}/location`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lng, lat, isLiveTracking: true, setAvailable: true })
          });
          await fetchProviders();
          if (user) await loadUserWorkspace(user);
          alert('Active GPS location updated & live radar enabled!');
        } catch (err) {
          console.error(err);
        }
      },
      () => alert('Please allow browser location access to broadcast your active location.')
    );
  };

  const updateGigLocation = async (gigId) => {
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentPosition([lat, lng]);
        try {
          await fetch(`${API_BASE}/gigs/${gigId}/location`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lng, lat })
          });
          if (user) await loadUserWorkspace(user);
          await fetchGigs();
        } catch (err) {
          console.error(err);
        }
      },
      () => alert('Please allow browser location access to update your current location.')
    );
  };

  const openDashboard = async () => {
    if (!user) return setView('login');
    await loadUserWorkspace(user);
    setView('dashboard');
  };

  const openEditBusiness = (p) => {
    setSelectedProvider(p);
    setProviderForm({
      name: p.name || '',
      category: p.category || '',
      talentType: p.talentType || 'graduate',
      university: p.university || '',
      qualification: p.qualification || '',
      graduationYear: p.graduationYear || '',
      skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
      hourlyRate: p.hourlyRate || '',
      rateType: p.rateType || 'negotiable',
      availabilityMode: p.availabilityMode || 'immediate',
      workPreference: p.workPreference || 'hybrid',
      description: p.description || '',
      avatar: p.avatarUrl || '',
      position:
        p.location?.coordinates?.length === 2
          ? [p.location.coordinates[1], p.location.coordinates[0]]
          : DEFAULT_COORDS,
      capstoneProjects: p.capstoneProjects || [],
      servicePackages: p.servicePackages || []
    });
    setView('editBusiness');
  };

  const viewProviderDetails = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/providers/profile/${id}`);
      const data = await res.json();
      setSelectedProvider(data);
      setView('providerDetails');
    } catch (err) {
      console.error(err);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to leave a review.');
    try {
      const res = await fetch(`${API_BASE}/providers/${selectedProvider._id}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewerName: user.email, rating: reviewRating, text: reviewText })
      });
      const data = await res.json();
      setSelectedProvider(data);
      setReviewText('');
      setReviewRating(5);
    } catch (err) {
      console.error(err);
    }
  };

  // Piece-Job Board handlers
  const handleFilterGigs = ({ keyword: kw, category: cat, gigType: gt, workMode: wm }) => {
    const params = new URLSearchParams();
    if (kw) params.set('keyword', kw);
    if (cat && cat !== 'all') params.set('category', cat);
    if (gt && gt !== 'all') params.set('gigType', gt);
    if (wm && wm !== 'all') params.set('workMode', wm);
    const qs = params.toString();
    fetchGigs(qs ? `?${qs}` : '');
  };

  const handleSelectGig = async (id) => {
    try {
      const qs = user?.id ? `?viewerId=${encodeURIComponent(user.id)}` : '';
      const res = await fetch(`${API_BASE}/gigs/${id}${qs}`);
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'This piece job is no longer publicly available.');
        await fetchGigs();
        return;
      }
      setSelectedGig(data);
      setView('gigs');
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostGig = async (payload) => {
    try {
      const res = await fetch(`${API_BASE}/gigs/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert('Piece Job Published!');
        await fetchGigs();
        await loadUserWorkspace(user);
        setSelectedGig(null);
        setView('gigs');
      } else {
        const errData = await res.json();
        alert(errData.message || 'Could not publish piece job');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApplyToGig = async (gigId, payload) => {
    try {
      const res = await fetch(`${API_BASE}/gigs/${gigId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedGig(data);
        await fetchGigs();
        await loadUserWorkspace(user);
        alert('Quote submitted! Track its status in your Dashboard.');
      } else {
        alert(data.message || 'Could not submit quote');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateApplicationStatus = async (gigId, appId, status) => {
    try {
      const res = await fetch(`${API_BASE}/gigs/${gigId}/application/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        if (status === 'accepted') {
          setGigs((prev) => prev.filter((g) => g._id !== gigId));
          if (selectedGig && selectedGig._id === gigId) setSelectedGig(null);
        }
        await loadUserWorkspace(user);
        await fetchGigs();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateGigStatus = async (gigId, status) => {
    try {
      const res = await fetch(`${API_BASE}/gigs/${gigId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        if (status !== 'open') {
          setGigs((prev) => prev.filter((g) => g._id !== gigId));
          if (selectedGig && selectedGig._id === gigId) setSelectedGig(null);
        }
        await loadUserWorkspace(user);
        await fetchGigs();
        await fetchProviders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExtendGigDeadline = async (gigId, expiresAt) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/gigs/${gigId}/extend`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, expiresAt })
      });
      const data = await res.json();
      if (res.ok) {
        await loadUserWorkspace(user);
        await fetchGigs();
        alert('Deadline updated!');
      } else {
        alert(data.message || 'Could not extend deadline.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openGigsCount = gigs.filter(
    (g) =>
      g.status === 'open' &&
      !g.isRedFlagged &&
      !g.isArchived &&
      !g.applications?.some((a) => a.status === 'accepted') &&
      (!g.expiresAt || new Date(g.expiresAt).getTime() > Date.now())
  ).length;

  // Engagement & Notification handlers
  const refreshEngagementLists = async (updatedEngagement = null) => {
    if (updatedEngagement?._id) {
      setEngagements((prev) => {
        const exists = prev.some((e) => e._id === updatedEngagement._id);
        return exists
          ? prev.map((e) => (e._id === updatedEngagement._id ? updatedEngagement : e))
          : [updatedEngagement, ...prev];
      });
    }
    if (user) await loadUserWorkspace(user);
  };

  const openEngageModal = (provider, prefillPackage = null, prefillGig = null) => {
    if (!user) return setView('login');
    setEngageModalState({
      isOpen: true,
      provider,
      prefillPackage,
      prefillGig
    });
  };

  const handleEngageApplicant = (gig, app) => {
    const prof = typeof app.applicantProviderId === 'object' ? app.applicantProviderId : null;
    if (!prof) return alert('Applicant does not have a talent profile linked.');
    openEngageModal(prof, null, gig);
  };

  const handleCreateEngagement = async (payload) => {
    try {
      const res = await fetch(`${API_BASE}/engagements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setEngageModalState({ isOpen: false, provider: null, prefillPackage: null, prefillGig: null });
        setSelectedEngagementId(data._id);
        await refreshEngagementLists(data);
        await fetchGigs();
        setView('engagements');
      } else {
        alert(data.message || 'Could not initiate engagement.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendEngagementMessage = async (engagementId, text) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderUserId: user.id,
          senderName: user.email?.split('@')[0] || 'User',
          text
        })
      });
      const data = await res.json();
      if (res.ok) await refreshEngagementLists(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAgreeEngagementTerms = async (engagementId) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/agreement`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, action: 'agree' })
      });
      const data = await res.json();
      if (res.ok) await refreshEngagementLists(data);
      else alert(data.message || 'Could not confirm agreement.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateEngagementTerms = async (engagementId, termsPayload) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/agreement`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, action: 'update_terms', ...termsPayload })
      });
      const data = await res.json();
      if (res.ok) await refreshEngagementLists(data);
      else alert(data.message || 'Could not update terms.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartEngagementJob = async (engagementId) => {
    if (!user) return;
    const startWithCoords = async (coords) => {
      try {
        const res = await fetch(`${API_BASE}/engagements/${engagementId}/start`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            lng: coords?.[1],
            lat: coords?.[0]
          })
        });
        const data = await res.json();
        if (res.ok) await refreshEngagementLists(data);
        else alert(data.message || 'Could not start job.');
      } catch (err) {
        console.error(err);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setCurrentPosition(coords);
          startWithCoords(coords);
        },
        () => startWithCoords(currentPosition)
      );
    } else {
      startWithCoords(currentPosition);
    }
  };

  const handleUpdateEngagementWorkerLocation = async (engagementId) => {
    if (!user) return;
    if (!navigator.geolocation) return alert('Geolocation is not supported by your browser.');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentPosition([lat, lng]);
        try {
          const res = await fetch(`${API_BASE}/engagements/${engagementId}/location`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id, lng, lat })
          });
          const data = await res.json();
          if (res.ok) await refreshEngagementLists(data);
          else alert(data.message || 'Could not update GPS location.');
        } catch (err) {
          console.error(err);
        }
      },
      () => alert('Please allow browser location access to broadcast your live location.')
    );
  };

  const handleMarkEngagementArrived = async (engagementId) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/arrive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (res.ok) await refreshEngagementLists(data);
      else alert(data.message || 'Could not confirm arrival.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitEngagementFeedback = async (engagementId, feedbackPayload) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          authorName: user.email?.split('@')[0] || 'User',
          ...feedbackPayload
        })
      });
      const data = await res.json();
      if (res.ok) await refreshEngagementLists(data);
      else alert(data.message || 'Could not save daily feedback.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateEngagementStatus = async (engagementId, status) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/engagements/${engagementId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, status })
      });
      const data = await res.json();
      if (res.ok) {
        await refreshEngagementLists(data);
        await fetchProviders();
      } else {
        alert(data.message || 'Could not update status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkNotificationRead = async (notifId) => {
    try {
      await fetch(`${API_BASE}/notifications/${notifId}/read`, { method: 'PATCH' });
      if (user) await loadUserWorkspace(user);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!user) return;
    try {
      await fetch(`${API_BASE}/notifications/user/${user.id}/read-all`, { method: 'PATCH' });
      await loadUserWorkspace(user);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-blue-500/30 pb-20">
      <AnimatedBackground />

      <nav className="sticky top-0 z-50 bg-slate-900/85 backdrop-blur-md border-b border-slate-800 px-4 md:px-6 py-3.5 flex flex-wrap justify-between items-center gap-3">
        <div
          className="cursor-pointer flex items-center gap-2.5"
          onClick={() => {
            fetchProviders();
            setView('home');
          }}
        >
          <span className="text-xl md:text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300">
            MotswanaMarket
          </span>
          <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">
            Graduates · Engineers · Builders
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:gap-4 text-sm">
          <button
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              view === 'home' ? 'bg-slate-800 text-cyan-300' : 'text-slate-300 hover:text-white'
            }`}
            onClick={() => {
              fetchProviders();
              setView('home');
            }}
          >
            Find Talent
          </button>
          <button
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              view === 'gigs' ? 'bg-slate-800 text-cyan-300' : 'text-slate-300 hover:text-white'
            }`}
            onClick={() => {
              setSelectedGig(null);
              fetchGigs();
              setView('gigs');
            }}
          >
            Piece-Job Board ({openGigsCount})
          </button>
          <button
            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-semibold"
            onClick={() => (user ? setView('postGig') : setView('login'))}
          >
            + Post Piece Job
          </button>

          {!user ? (
            <>
              <button className="text-slate-300 hover:text-white font-medium px-2" onClick={() => setView('login')}>
                Login
              </button>
              <button
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-full font-medium"
                onClick={() => setView('registerUser')}
              >
                Register
              </button>
            </>
          ) : (
            <>
              {myProviders.length > 0 && (() => {
                const primary = myProviders[0];
                const isOnline = primary.is_available;
                return (
                  <button
                    type="button"
                    onClick={() => toggleAvailability(primary._id, true)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all ${
                      isOnline
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-slate-800 text-slate-300 border-slate-600 hover:border-slate-400'
                    }`}
                    title="Toggle Online & Live GPS Location (Yango/inDrive style)"
                  >
                    <span className={`inline-block w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                    {isOnline ? (primary.isLiveTracking ? 'Online · Live GPS' : 'Online') : 'Go Online'}
                  </button>
                );
              })()}
              <button
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  view === 'engagements' ? 'bg-slate-800 text-cyan-300' : 'text-cyan-300 hover:text-white'
                }`}
                onClick={() => {
                  loadUserWorkspace(user);
                  setView('engagements');
                }}
              >
                🤝 Engagements ({engagements.length})
              </button>
              <button
                className={`px-3 py-1.5 rounded-lg font-medium transition-all relative ${
                  view === 'notifications' ? 'bg-slate-800 text-cyan-300' : 'text-slate-300 hover:text-white'
                }`}
                onClick={() => {
                  loadUserWorkspace(user);
                  setView('notifications');
                }}
              >
                🔔 Alerts
                {unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-black rounded-full bg-rose-500 text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button className="text-cyan-400 hover:text-cyan-300 font-semibold px-2" onClick={openDashboard}>
                My Workspace
              </button>
              <button className="text-slate-400 hover:text-white text-xs" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8 relative z-10">
        {view === 'home' && (
          <div className="space-y-12">
            <div className="text-center space-y-6 mt-4">
              <div className="inline-flex flex-wrap justify-center gap-2">
                <Badge color="cyan">0% Commission Direct Hiring</Badge>
                <Badge color="purple">Post-Grad & University Talent</Badge>
                <Badge color="emerald">Quick Time-Off Piece Jobs</Badge>
              </div>

              <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white drop-shadow-lg leading-tight">
                Quick Access to{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                  Graduates, Engineers & Builders
                </span>
              </h1>

              <p className="text-base md:text-lg text-slate-300 max-w-3xl mx-auto">
                Connecting unemployed university graduates, post-graduates, engineers, and skilled builders with immediate piece jobs, CAD/data tasks, site repairs, and micro-internships.
              </p>

              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  primary
                  onClick={() => {
                    setSelectedGig(null);
                    fetchGigs();
                    setView('gigs');
                  }}
                >
                  Browse Open Piece Jobs ({openGigsCount})
                </Button>
                <Button
                  variant="emerald"
                  onClick={() => {
                    if (!user) return setView('registerUser');
                    setProviderForm(emptyProviderForm);
                    setView('registerBusiness');
                  }}
                >
                  {user ? '+ Offer My Skills for Piece Jobs' : 'Join as Graduate / Builder'}
                </Button>
              </div>

              <GlassCard className="max-w-5xl mx-auto !p-4 mt-6">
                <form onSubmit={handleSmartSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <Input
                    type="text"
                    placeholder="Search skill, degree, or trade (e.g. AutoCAD, Civil, Python, Solar, Mason)..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="md:col-span-5 !py-3"
                  />
                  <Select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="md:col-span-3 !py-3"
                  >
                    <option value="all">All Disciplines</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(e.target.value)}
                    className="md:col-span-2 !py-3"
                  >
                    <option value="5000">Within 5 km</option>
                    <option value="20000">Within 20 km</option>
                    <option value="50000">Within 50 km</option>
                    <option value="all">All Botswana</option>
                  </Select>
                  <Button primary type="submit" disabled={isLocating} className="md:col-span-2 !py-3">
                    {isLocating ? 'Locating...' : 'Find Talent'}
                  </Button>
                </form>

                {/* Quick Filter Chips */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-700/50">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'All Available', talent: 'all', wp: 'all' },
                      { label: '🎓 Graduates & Post-Grads', talent: 'graduates', wp: 'all' },
                      { label: '⚙️ Engineers', talent: 'engineer', wp: 'all' },
                      { label: '🛠️ Builders & Trades', talent: 'builders', wp: 'all' },
                      { label: '🌐 Remote-Ready', talent: 'all', wp: 'remote' }
                    ].map((chip) => {
                      const active = talentFilter === chip.talent && workPrefFilter === chip.wp;
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => handleQuickFilter(chip.talent, chip.wp)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            active
                              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                              : 'bg-slate-900/60 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 bg-slate-900/70 p-1 rounded-lg border border-slate-700">
                    <button
                      type="button"
                      onClick={() => setDisplayMode('grid')}
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        displayMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDisplayMode('map');
                        refreshCurrentPosition(true);
                      }}
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        displayMode === 'map' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Live Radar Map
                    </button>
                  </div>
                </div>
              </GlassCard>
            </div>

            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400">⚡</span> Available Graduates, Engineers & Builders ({providers.length})
                </h2>
              </div>

              {providers.length === 0 ? (
                <GlassCard className="text-center py-14 space-y-3">
                  <h3 className="text-xl text-white font-semibold">No matching freelancers found nearby</h3>
                  <p className="text-slate-400 text-sm">
                    Try expanding the radius to "All Botswana", switching filters, or post a piece job on the board so available graduates apply to you.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <Button onClick={() => handleQuickFilter('all', 'all')}>Reset Filters</Button>
                    <Button primary onClick={() => (user ? setView('postGig') : setView('login'))}>
                      + Post a Piece Job
                    </Button>
                  </div>
                </GlassCard>
              ) : displayMode === 'map' ? (
                <GlassCard className="!p-4">
                  <LiveRadarMap
                    providerPosition={currentPosition || DEFAULT_COORDS}
                    providerLabel={currentPosition ? 'Your Current Location (Job Provider)' : 'Default Area (Click Refresh for GPS)'}
                    graduates={providers}
                    onRefreshProviderGps={() => refreshCurrentPosition(false)}
                    onSelectGraduateProfile={viewProviderDetails}
                    heightClass="h-[520px]"
                  />
                </GlassCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {providers.slice(0, 18).map((p) => (
                    <ProviderCard key={p._id} provider={p} providerPosition={currentPosition} onSelect={viewProviderDetails} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'gigs' && (
          <GigBoard
            gigs={gigs}
            selectedGig={selectedGig}
            setSelectedGig={setSelectedGig}
            onSelectGig={handleSelectGig}
            onFilterGigs={handleFilterGigs}
            onOpenPostGig={() => (user ? setView('postGig') : setView('login'))}
            onApplyToGig={handleApplyToGig}
            user={user}
            myProviders={myProviders}
            currentPosition={currentPosition}
            onRefreshGps={() => refreshCurrentPosition(false)}
          />
        )}

        {view === 'postGig' && user && (
          <PostGigForm
            user={user}
            currentPosition={currentPosition}
            onSubmit={handlePostGig}
            onCancel={() => setView('gigs')}
          />
        )}

        {view === 'providerDetails' && selectedProvider && (
          <ProviderDetails
            provider={selectedProvider}
            providerPosition={currentPosition}
            onRefreshProviderGps={() => refreshCurrentPosition(false)}
            user={user}
            onBack={() => setView('home')}
            onEngageProvider={openEngageModal}
            reviewText={reviewText}
            setReviewText={setReviewText}
            reviewRating={reviewRating}
            setReviewRating={setReviewRating}
            onSubmitReview={submitReview}
          />
        )}

        {view === 'dashboard' && user && (
          <Dashboard
            user={user}
            myProviders={myProviders}
            myPostedGigs={myPostedGigs}
            myAppliedGigs={myAppliedGigs}
            engagementsCount={engagements.length}
            currentPosition={currentPosition}
            onRefreshGps={() => refreshCurrentPosition(false)}
            onShareLiveLocation={shareLiveLocation}
            onUpdateGigLocation={updateGigLocation}
            onNewProfile={() => {
              setProviderForm(emptyProviderForm);
              setView('registerBusiness');
            }}
            onNewGig={() => setView('postGig')}
            onOpenEngagements={() => {
              loadUserWorkspace(user);
              setView('engagements');
            }}
            onEngageApplicant={handleEngageApplicant}
            onToggleAvailability={toggleAvailability}
            onEditProfile={openEditBusiness}
            onViewProfile={viewProviderDetails}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            onUpdateGigStatus={handleUpdateGigStatus}
            onExtendGigDeadline={handleExtendGigDeadline}
          />
        )}

        {view === 'engagements' && user && (
          <EngagementWorkspace
            user={user}
            engagements={engagements}
            selectedEngagementId={selectedEngagementId}
            setSelectedEngagementId={setSelectedEngagementId}
            onRefreshEngagements={() => loadUserWorkspace(user)}
            onSendMessage={handleSendEngagementMessage}
            onAgreeTerms={handleAgreeEngagementTerms}
            onUpdateTerms={handleUpdateEngagementTerms}
            onStartJob={handleStartEngagementJob}
            onUpdateWorkerLocation={handleUpdateEngagementWorkerLocation}
            onMarkArrived={handleMarkEngagementArrived}
            onSubmitFeedback={handleSubmitEngagementFeedback}
            onUpdateStatus={handleUpdateEngagementStatus}
            currentPosition={currentPosition}
          />
        )}

        {view === 'notifications' && user && (
          <NotificationsPanel
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onOpenEngagement={(engagementId) => {
              setSelectedEngagementId(engagementId);
              loadUserWorkspace(user);
              setView('engagements');
            }}
          />
        )}

        {(view === 'registerBusiness' || view === 'editBusiness') && user && (
          <ProviderForm
            isEdit={view === 'editBusiness'}
            formState={providerForm}
            setFormState={setProviderForm}
            onImageUpload={handleImageUpload}
            onSubmit={view === 'editBusiness' ? handleEditProvider : handleAddProvider}
            onCancel={() => (view === 'editBusiness' ? openDashboard() : setView('home'))}
          />
        )}

        {/* AUTH VIEWS */}
        {(view === 'registerUser' || view === 'login') && (
          <div className="flex justify-center items-center py-14">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-2">
                {view === 'registerUser' ? 'Create Account' : 'Welcome Back'}
              </h2>
              <p className="text-slate-400 text-xs text-center mb-6">
                Join as a graduate/builder looking for piece jobs or as a client hiring short-term talent.
              </p>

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
                <div className="h-px bg-slate-700 flex-1" />
                <span className="text-slate-500 text-sm">OR</span>
                <div className="h-px bg-slate-700 flex-1" />
              </div>

              <form onSubmit={view === 'registerUser' ? handleRegisterUser : handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1.5">Email Address</label>
                  <Input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} />
                </div>
                <div>
                  <div className="flex justify-between mb-1.5">
                    <label className="block text-sm font-medium text-slate-400">Password</label>
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => setView('forgotPassword')}
                        className="text-xs text-cyan-400 hover:text-cyan-300"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} />
                </div>
                {view === 'registerUser' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1.5">I am joining to:</label>
                    <Select value={authRole} onChange={(e) => setAuthRole(e.target.value)}>
                      <option value="provider">Find Piece Jobs (Graduate / Engineer / Builder)</option>
                      <option value="client">Hire Talent / Post Piece Jobs (Public / Employer)</option>
                      <option value="both">Both (Offer Skills & Post Jobs)</option>
                    </Select>
                  </div>
                )}
                <Button primary type="submit" className="w-full mt-2">
                  {view === 'registerUser' ? 'Sign Up' : 'Login'}
                </Button>
              </form>
            </GlassCard>
          </div>
        )}

        {view === 'forgotPassword' && (
          <div className="flex justify-center items-center py-16">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-3">Reset Password</h2>
              <p className="text-slate-400 text-center text-sm mb-6">
                Enter your email and we'll generate a password reset link.
              </p>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1.5">Email Address</label>
                  <Input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} />
                </div>
                <Button primary type="submit" className="w-full">
                  Send Reset Link
                </Button>
                <div className="text-center mt-4">
                  <button type="button" onClick={() => setView('login')} className="text-cyan-400 hover:text-cyan-300 text-sm">
                    ← Back to Login
                  </button>
                </div>
              </form>
            </GlassCard>
          </div>
        )}

        {view === 'resetPassword' && (
          <div className="flex justify-center items-center py-16">
            <GlassCard className="w-full max-w-md">
              <h2 className="text-3xl font-bold text-white text-center mb-6">Create New Password</h2>
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1.5">New Password</label>
                  <Input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <Button primary type="submit" className="w-full">
                  Save New Password
                </Button>
              </form>
            </GlassCard>
          </div>
        )}
      </div>

      {engageModalState.isOpen && engageModalState.provider && (
        <EngageModal
          key={`${engageModalState.provider._id}-${engageModalState.prefillPackage?.title || ''}-${engageModalState.prefillGig?._id || ''}`}
          isOpen={engageModalState.isOpen}
          onClose={() =>
            setEngageModalState({ isOpen: false, provider: null, prefillPackage: null, prefillGig: null })
          }
          onSubmit={handleCreateEngagement}
          user={user}
          provider={engageModalState.provider}
          prefillPackage={engageModalState.prefillPackage}
          prefillGig={engageModalState.prefillGig}
          currentPosition={currentPosition}
        />
      )}
    </div>
  );
}

export default App;
