const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const { protect, allow } = require('../middleware/auth');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const services = [
  ['S001','Home Services','AC Repair',2500,6000],['S002','Home Services','Electrician',800,3000],['S003','Home Services','Plumber',700,2800],['S004','Home Services','Deep Cleaning',3000,9000],['S005','Home Services','Carpenter',1000,4000],['S006','Home Services','Pest Control',2500,7000],['S007','Health','GP Consultation',1000,2500],['S008','Health','Lab Test at Home',1500,6000],['S009','Health','Physiotherapy Session',2000,4500],['S010','Health','Dental Check-up',1500,4000],['S011','Bills & Top-ups','Electricity Bill',2000,25000],['S012','Bills & Top-ups','Mobile Top-up',100,2000],['S013','Bills & Top-ups','Internet Bill',2500,6000],['S014','Bills & Top-ups','Gas Bill',500,6000],['S015','Education','Home Tutor (Math)',3000,12000],['S016','Education','Quran Tutor',2500,8000],['S017','Education','Coding Class',4000,15000]
].map(([id,category,name,min,max]) => ({ id, category, name, min, max }));

const signToken = user => jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

router.get('/services', (req, res) => res.json({ services }));

router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'Customer', phone, area, adminInviteCode } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (role === 'Admin' && adminInviteCode !== process.env.ADMIN_INVITE_CODE) return res.status(403).json({ message: 'Invalid admin invite code' });
    if (!['Customer','Provider','Admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), role, phone, area });
    if (role === 'Provider') {
      const providerCategory = req.body.providerCategory || 'Home Services';
      await ProviderProfile.create({
        user: user._id,
        providerName: name,
        providerCode: `P${String(Date.now()).slice(-6)}`,
        serviceId: req.body.serviceId || (providerCategory === 'Health' ? 'S007' : 'S004'),
        category: providerCategory,
        areasServed: req.body.areas ? req.body.areas.split(',').map(v => v.trim()).filter(Boolean) : (area ? [area] : []),
        yearsExperience: Number(req.body.yearsExperience || 0),
        verificationStatus: 'Pending'
      });
    }
    res.status(201).json({ token: signToken(user), user: { id: user._id, name, email, role, area, walletBalance: user.walletBalance } });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, role: requestedRole, area } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid credentials' });
    if (requestedRole && requestedRole !== user.role) return res.status(403).json({ message: `This account is registered as ${user.role}, not ${requestedRole}` });
    if (user.role === 'Customer' && area) {
      user.area = area;
      await user.save();
    }
    if (user.role === 'Provider' && area) {
      await ProviderProfile.updateMany({ user: user._id }, { $addToSet: { areasServed: area } });
    }
    res.json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, area: user.area, walletBalance: user.walletBalance } });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

router.get('/providers', async (req, res) => {
  const { category, area } = req.query;
  const filter = { verificationStatus: 'Verified' };
  if (category) filter.category = category;
  if (area) filter.areasServed = area;
  const providers = await ProviderProfile.find(filter).populate('user', 'name area').lean();
  res.json({ providers });
});

router.post('/providers/apply', protect, allow('Provider'), upload.array('documents', 4), async (req, res) => {
  const profile = await ProviderProfile.create({
    user: req.user.id, providerName: req.body.providerName, providerCode: `P${Date.now().toString().slice(-6)}`,
    serviceId: req.body.serviceId, category: req.body.category, areasServed: (req.body.areasServed || '').split(',').map(v => v.trim()).filter(Boolean),
    yearsExperience: Number(req.body.yearsExperience || 0),
    documents: (req.files || []).map(file => ({ name: file.originalname, url: `upload://${file.originalname}` }))
  });
  res.status(201).json({ profile });
});

router.get('/admin/customers', protect, allow('Admin'), async (req, res) => {
  const admin = await User.findById(req.user.id);
  const filter = { role: 'Customer' };
  if (admin?.area && admin.area !== 'Karachi') filter.area = admin.area;
  const customers = await User.find(filter).select('name email phone area walletBalance').sort({ name: 1 });
  res.json({ customers });
});

router.get('/admin/providers', protect, allow('Admin'), async (req, res) => {
  const admin = await User.findById(req.user.id);
  const adminArea = admin?.area && admin.area !== 'Karachi' ? admin.area : null;
  const filter = adminArea ? { areasServed: adminArea } : {};
  const providers = await ProviderProfile.find(filter).populate('user', 'name email area phone').sort({ createdAt: -1 });
  res.json({ providers });
});

router.patch('/providers/:id/verify', protect, allow('Admin'), async (req, res) => {
  const admin = await User.findById(req.user.id);
  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) return res.status(404).json({ message: 'Provider not found' });
  if (admin?.area && admin.area !== 'Karachi' && !profile.areasServed?.includes(admin.area)) return res.status(403).json({ message: `You can verify providers only in ${admin.area}` });
  profile.verificationStatus = req.body.status;
  await profile.save();
  if (profile.user) {
    await Notification.create({ user: profile.user, title: 'Provider application updated', message: `Your application is now ${req.body.status}`, booking: null });
    req.app.get('io')?.to(String(profile.user)).emit('provider:update', { profile });
  }
  res.json({ profile });
});

router.post('/bookings', protect, allow('Customer'), async (req, res) => {
  const count = await Booking.countDocuments();
  const providerProfile = await ProviderProfile.findById(req.body.providerProfileId);
  if (!providerProfile) return res.status(404).json({ message: 'Verified provider not found' });
  const booking = await Booking.create({
    trackingNumber: `SH-2026-${String(count + 1).padStart(4, '0')}`,
    customer: req.user.id, provider: providerProfile.user, providerProfile: providerProfile._id,
    serviceId: req.body.serviceId, serviceName: req.body.serviceName, category: req.body.category,
    area: req.body.area, scheduledFor: req.body.scheduledFor, quotedPrice: req.body.quotedPrice,
    statusHistory: [{ status: 'Requested', note: 'Booking created' }]
  });
  await Notification.create({ user: providerProfile.user, title: 'New booking request', message: `${booking.trackingNumber} needs a provider`, booking: booking._id });
  req.app.get('io')?.to(String(providerProfile.user)).emit('booking:new', { booking });
  req.app.get('io')?.to(String(req.user.id)).emit('booking:update', { booking });
  res.status(201).json({ booking });
});

router.get('/bookings', protect, async (req, res) => {
  let filter = {};
  if (req.user.role === 'Customer') filter.customer = req.user.id;
  if (req.user.role === 'Provider') filter.provider = req.user.id;
  if (req.user.role === 'Admin') {
    const admin = await User.findById(req.user.id);
    if (admin?.area && admin.area !== 'Karachi') filter.area = admin.area;
  }
  const bookings = await Booking.find(filter).populate('customer','name email area').populate('provider','name email').sort({ createdAt: -1 });
  res.json({ bookings });
});

router.get('/bookings/:id', protect, async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('customer','name email area').populate('provider','name email');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (req.user.role !== 'Admin' && ![String(booking.customer._id), String(booking.provider._id)].includes(req.user.id)) return res.status(403).json({ message: 'Not your booking' });
  res.json({ booking });
});

router.patch('/bookings/:id/status', protect, allow('Provider','Admin'), async (req, res) => {
  const statuses = ['Requested','Accepted','On the way','In Progress','Completed','Cancelled'];
  if (!statuses.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status' });
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (req.user.role === 'Provider' && String(booking.provider) !== req.user.id) return res.status(403).json({ message: 'Not your job' });
  booking.status = req.body.status;
  booking.statusHistory.push({ status: req.body.status, note: req.body.note || `Updated by ${req.user.role}` });
  await booking.save();
  await Notification.create({ user: booking.customer, title: 'Booking status updated', message: `${booking.trackingNumber} is now ${req.body.status}`, booking: booking._id });
  req.app.get('io')?.to(String(booking.customer)).emit('booking:update', { booking });
  req.app.get('io')?.to(String(booking.provider)).emit('booking:update', { booking });
  res.json({ booking });
});

router.post('/bookings/:id/pay', protect, allow('Customer'), async (req, res) => {
  const key = req.headers['idempotency-key'];
  if (!key) return res.status(400).json({ message: 'Idempotency-Key header required' });
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (String(booking.customer) !== req.user.id) return res.status(403).json({ message: 'Not your booking' });
  if (booking.paymentIdempotencyKey === key && booking.receiptPaid) return res.json({ booking, receipt: { id: `RC-${booking.trackingNumber}`, amount: booking.quotedPrice, status: 'Paid', reused: true } });
  const user = await User.findById(req.user.id);
  if (booking.quotedPrice > user.walletBalance) return res.status(400).json({ message: 'Insufficient wallet balance' });
  user.walletBalance -= booking.quotedPrice;
  await user.save();
  booking.payment = 'Wallet'; booking.paymentIdempotencyKey = key; booking.receiptPaid = true;
  await booking.save();
  res.json({ booking, receipt: { id: `RC-${booking.trackingNumber}`, amount: booking.quotedPrice, status: 'Paid', method: 'Sahulat Wallet' } });
});

router.get('/notifications', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30);
  const unreadCount = await Notification.countDocuments({ user: req.user.id, read: false });
  res.json({ notifications, unreadCount });
});
router.patch('/notifications/read', protect, async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { $set: { read: true } });
  res.json({ unreadCount: 0 });
});

router.get('/admin/stats', protect, allow('Admin'), async (req, res) => {
  const admin = await User.findById(req.user.id);
  const adminArea = admin?.area && admin.area !== 'Karachi' ? admin.area : null;
  const bookingFilter = adminArea ? { area: adminArea } : {};
  const providerFilter = adminArea ? { areasServed: adminArea } : {};
  const customerFilter = adminArea ? { role: 'Customer', area: adminArea } : { role: 'Customer' };
  const [bookings, providers, customers] = await Promise.all([Booking.find(bookingFilter).lean(), ProviderProfile.find(providerFilter).lean(), User.countDocuments(customerFilter)]);
  const status = {}; const category = {}; const area = {}; let revenue = 0;
  bookings.forEach(b => { status[b.status] = (status[b.status] || 0) + 1; category[b.category || 'Other'] = (category[b.category || 'Other'] || 0) + 1; area[b.area || 'Other'] = (area[b.area || 'Other'] || 0) + 1; if (b.receiptPaid) revenue += b.quotedPrice || 0; });
  res.json({ totalBookings: bookings.length, customers, providers: providers.length, revenue, status, category, area });
});

module.exports = router;
