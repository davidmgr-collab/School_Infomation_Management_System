
import { useEffect, useMemo, useState } from 'react';
import api, { getResponseData } from '../services/api';

const LOCATION_API =
  'https://api.openadmindata.org/api/v1/countries/rw.json';

// ==========================================
// LOCAL DATE HELPERS
// ==========================================

// Get today's date using the local calendar.
// Avoids UTC timezone date shifting.
const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Normalize a database date for an HTML date input.
// Handles:
// 2020-05-15
// 2020-05-15T00:00:00.000Z
// Date objects
const normalizeDate = value => {
  if (!value) return '';

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';

    // Use local date components, not toISOString().
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  const stringValue = String(value).trim();

  // MySQL DATE and ISO datetime strings.
  const match = stringValue.match(/^(\d{4}-\d{2}-\d{2})/);

  return match ? match[1] : '';
};

const today = getToday();

const emptyForm = {
  first_name: '',
  last_name: '',
  gender: 'Male',
  date_of_birth: '',

  father_name: '',
  father_phone: '',

  mother_name: '',
  mother_phone: '',

  guardian_name: '',
  guardian_phone: '',

  primary_whatsapp_contact: 'guardian',

  province: '',
  district: '',
  sector: '',

  address: '',
  academic_year_id: '',
  combination_id: ''
};

// ==========================================
// DATE VALIDATION
// ==========================================

const isValidDate = value => {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  // Construct using local date components.
  const date = new Date(year, month - 1, day);

  const isRealDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;

  if (!isRealDate) return false;

  return value <= getToday();
};

// ==========================================
// RWANDA PHONE VALIDATION
// ==========================================

const cleanPhone = value =>
  String(value || '').replace(/\D/g, '').slice(0, 10);

const isValidRwandaPhone = value =>
  /^07\d{8}$/.test(value);

// ==========================================
// RWANDA LOCATION DATA HELPERS
// ==========================================

const cleanName = item => {
  if (!item) return '';

  if (typeof item === 'string') return item.trim();

  if (typeof item.name_en === 'string') {
    return item.name_en.trim();
  }

  if (typeof item.name === 'string') {
    return item.name.trim();
  }

  if (item.name && typeof item.name === 'object') {
    return String(
      item.name.en ||
      item.name.local ||
      ''
    ).trim();
  }

  if (typeof item.label === 'string') {
    return item.label.trim();
  }

  return '';
};

const getId = item => {
  const id = item?.id ?? item?.code?.id;
  return id === undefined || id === null ? '' : String(id);
};

const getParentId = item => {
  const id =
    item?.parent_id ??
    item?.parent?.id ??
    item?.parent?.code?.id;

  return id === undefined || id === null ? '' : String(id);
};

const getCollection = (root, names) => {
  for (const name of names) {
    const collection = root?.[name];

    if (Array.isArray(collection)) {
      return collection;
    }

    if (Array.isArray(collection?.items)) {
      return collection.items;
    }

    if (Array.isArray(collection?.data)) {
      return collection.data;
    }
  }

  return [];
};

// ==========================================
// NORMALIZE RWANDA LOCATION HIERARCHY
// ==========================================

const normalizeLocationTree = payload => {
  const root = payload?.data || payload?.country || payload;

  if (!root) {
    throw new Error('The Rwanda location API returned empty data.');
  }

  const provinces = getCollection(root, [
    'province',
    'provinces'
  ]);

  const districts = getCollection(root, [
    'district',
    'districts'
  ]);

  const sectors = getCollection(root, [
    'sector',
    'sectors'
  ]);

  if (
    provinces.length > 0 &&
    districts.length > 0
  ) {
    const normalized = provinces
      .map(province => {
        const provinceId = getId(province);

        const provinceDistricts = districts
          .filter(district => {
            return getParentId(district) === provinceId;
          })
          .map(district => {
            const districtId = getId(district);

            const districtSectors = sectors
              .filter(sector => {
                return getParentId(sector) === districtId;
              })
              .map(cleanName)
              .filter(Boolean)
              .sort((a, b) => a.localeCompare(b));

            return {
              name: cleanName(district),
              sectors: districtSectors
            };
          })
          .filter(district => district.name)
          .sort((a, b) => a.name.localeCompare(b.name));

        return {
          name: cleanName(province),
          districts: provinceDistricts
        };
      })
      .filter(province => province.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    const districtCount = normalized.reduce(
      (total, province) => total + province.districts.length,
      0
    );

    if (
      normalized.length === 5 &&
      districtCount === 30
    ) {
      return normalized;
    }

    throw new Error(
      `Rwanda locations were received, but the hierarchy could not be matched correctly. Provinces: ${normalized.length}, districts: ${districtCount}.`
    );
  }

  const nestedProvinces = Array.isArray(root)
    ? root
    : root?.children ||
      root?.divisions ||
      root?.items ||
      [];

  if (!Array.isArray(nestedProvinces)) {
    throw new Error('Unexpected Rwanda location dataset format.');
  }

  const normalized = nestedProvinces
    .map(province => {
      const provinceChildren =
        province?.children ||
        province?.divisions ||
        province?.items ||
        [];

      return {
        name: cleanName(province),

        districts: provinceChildren
          .map(district => {
            const districtChildren =
              district?.children ||
              district?.divisions ||
              district?.items ||
              [];

            return {
              name: cleanName(district),

              sectors: districtChildren
                .map(cleanName)
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b))
            };
          })
          .filter(district => district.name)
          .sort((a, b) => a.name.localeCompare(b.name))
      };
    })
    .filter(province => province.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const districtCount = normalized.reduce(
    (total, province) => total + province.districts.length,
    0
  );

  if (
    normalized.length !== 5 ||
    districtCount !== 30
  ) {
    throw new Error(
      'The Rwanda location dataset could not be loaded in the expected hierarchy.'
    );
  }

  return normalized;
};

// ==========================================
// STUDENTS COMPONENT
// ==========================================

export default function Students() {
  const [students, setStudents] = useState([]);
  const [years, setYears] = useState([]);
  const [levels, setLevels] = useState([]);
  const [combinations, setCombinations] = useState([]);

  const [locations, setLocations] = useState([]);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState('');

  const [levelId, setLevelId] = useState('');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [saving, setSaving] = useState(false);

  const showMessage = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
  };

  // ==========================================
  // LOCATION OPTIONS
  // ==========================================

  const selectedProvince = useMemo(
    () => locations.find(item => item.name === form.province),
    [locations, form.province]
  );

  const districtOptions = selectedProvince?.districts || [];

  const selectedDistrict = useMemo(
    () => districtOptions.find(item => item.name === form.district),
    [districtOptions, form.district]
  );

  const sectorOptions = selectedDistrict?.sectors || [];

  // ==========================================
  // LOAD STUDENTS AND ACADEMIC DATA
  // ==========================================

  const load = async () => {
    const [s, y, l] = await Promise.all([
      api.get('/students', { params: { search } }),
      api.get('/academic/years'),
      api.get('/academic/levels')
    ]);

    const studentData = getResponseData(s);
    const yearData = getResponseData(y);
    const levelData = getResponseData(l);

    setStudents(Array.isArray(studentData) ? studentData : []);
    setYears(Array.isArray(yearData) ? yearData : []);
    setLevels(Array.isArray(levelData) ? levelData : []);
  };

  useEffect(() => {
    load().catch(error =>
      showMessage(
        error.response?.data?.message ||
          'Could not load student information.',
        'error'
      )
    );
  }, [search]);

  // ==========================================
  // LOAD RWANDA LOCATION DATA
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadLocations = async () => {
      try {
        setLocationLoading(true);
        setLocationError('');

        const response = await fetch(LOCATION_API);

        if (!response.ok) {
          throw new Error(
            'Could not retrieve Rwanda location data.'
          );
        }

        const payload = await response.json();
        const result = normalizeLocationTree(payload);

        if (active) {
          setLocations(result);
        }
      } catch (error) {
        if (active) {
          console.error('Rwanda location loading error:', error);

          setLocationError(
            error.message ||
              'Could not load province, district and sector options.'
          );
        }
      } finally {
        if (active) {
          setLocationLoading(false);
        }
      }
    };

    loadLocations();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // LOAD COMBINATIONS
  // ==========================================

  useEffect(() => {
    api.get('/academic/combinations', {
      params: { level_id: levelId || undefined }
    })
      .then(response => {
        const data = getResponseData(response);
        setCombinations(Array.isArray(data) ? data : []);
      })
      .catch(() => setCombinations([]));
  }, [levelId]);

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = payload => {
    if (
      !payload.first_name ||
      !payload.last_name ||
      !payload.date_of_birth ||
      !payload.academic_year_id ||
      !payload.combination_id
    ) {
      return 'Please complete all required fields.';
    }

    if (
      payload.first_name.length > 80 ||
      payload.last_name.length > 80
    ) {
      return 'Student names cannot exceed 80 characters.';
    }

    const names = [
      payload.father_name,
      payload.mother_name,
      payload.guardian_name
    ];

    if (names.some(name => name.length > 120)) {
      return 'Parent and guardian names cannot exceed 120 characters.';
    }

    if (payload.address.length > 255) {
      return 'Address cannot exceed 255 characters.';
    }

    const phones = [
      payload.father_phone,
      payload.mother_phone,
      payload.guardian_phone
    ];

    if (
      phones.some(
        phone => phone && !isValidRwandaPhone(phone)
      )
    ) {
      return 'Phone numbers must contain exactly 10 digits and start with 07.';
    }

    const primaryPhone = {
      father: payload.father_phone,
      mother: payload.mother_phone,
      guardian: payload.guardian_phone
    }[payload.primary_whatsapp_contact];

    if (!primaryPhone) {
      return 'The selected primary WhatsApp contact must have a phone number.';
    }

    if (!isValidRwandaPhone(primaryPhone)) {
      return 'The primary WhatsApp contact must have a valid 10-digit Rwanda phone number starting with 07.';
    }

    if (
      !['Male', 'Female', 'Other'].includes(payload.gender)
    ) {
      return 'Please select a valid gender.';
    }

    if (!isValidDate(payload.date_of_birth)) {
      return 'Please enter a valid date of birth that is not in the future.';
    }

    if (
      !Number.isInteger(Number(payload.academic_year_id)) ||
      Number(payload.academic_year_id) <= 0
    ) {
      return 'Please select a valid academic year.';
    }

    if (
      !Number.isInteger(Number(payload.combination_id)) ||
      Number(payload.combination_id) <= 0
    ) {
      return 'Please select a valid combination.';
    }

    if (!payload.province) {
      return 'Please select the student province.';
    }

    if (!locations.some(item => item.name === payload.province)) {
      return 'Please select a valid province.';
    }

    if (!payload.district) {
      return 'Please select the student district.';
    }

    if (!districtOptions.some(item => item.name === payload.district)) {
      return 'Please select a valid district.';
    }

    if (
      payload.sector &&
      !sectorOptions.includes(payload.sector)
    ) {
      return 'Please select a valid sector.';
    }

    return null;
  };

  // ==========================================
  // SAVE STUDENT
  // ==========================================

  const save = async e => {
    e.preventDefault();

    if (saving) return;

    setMessage('');

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      gender: form.gender,

      // Always send the date as YYYY-MM-DD.
      // Do not convert it to an ISO datetime.
      date_of_birth: form.date_of_birth,

      father_name: form.father_name.trim(),
      father_phone: form.father_phone.trim(),

      mother_name: form.mother_name.trim(),
      mother_phone: form.mother_phone.trim(),

      guardian_name: form.guardian_name.trim(),
      guardian_phone: form.guardian_phone.trim(),

      primary_whatsapp_contact: form.primary_whatsapp_contact,

      province: form.province,
      district: form.district,
      sector: form.sector,

      address: form.address.trim(),

      academic_year_id: form.academic_year_id,
      combination_id: form.combination_id
    };

    const validationError = validateForm(payload);

    if (validationError) {
      showMessage(validationError, 'error');
      return;
    }

    try {
      setSaving(true);

      if (editing) {
        await api.put(`/students/${editing}`, payload);
      } else {
        const response = await api.post('/students', payload);

        const result = getResponseData(response);

        showMessage(
          `Student registered successfully. Admission number: ${result?.admission_number || 'Generated automatically'}.`,
          'success'
        );
      }

      setForm(emptyForm);
      setEditing(null);
      setLevelId('');

      await load();

      if (editing) {
        showMessage(
          'Student information updated successfully.',
          'success'
        );
      }
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
          'Could not save student.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // EDIT STUDENT
  // ==========================================

  const edit = student => {
    setEditing(student.id);

    setForm({
      first_name: student.first_name || '',
      last_name: student.last_name || '',
      gender: student.gender || 'Male',

      // Fix date shifting when editing.
      date_of_birth: normalizeDate(student.date_of_birth),

      father_name: student.father_name || '',
      father_phone: cleanPhone(student.father_phone || ''),

      mother_name: student.mother_name || '',
      mother_phone: cleanPhone(student.mother_phone || ''),

      guardian_name: student.guardian_name || '',
      guardian_phone: cleanPhone(student.guardian_phone || ''),

      primary_whatsapp_contact:
        student.primary_whatsapp_contact || 'guardian',

      province: student.province || '',
      district: student.district || '',
      sector: student.sector || '',

      address: student.address || '',

      academic_year_id: student.academic_year_id || '',
      combination_id: student.combination_id || ''
    });

    setLevelId(String(student.level_id || ''));

    window.scrollTo({ top: 0, behavior: 'smooth' });

    showMessage('You are editing this student record.', 'info');
  };

  const cancelEdit = () => {
    setEditing(null);
    setForm(emptyForm);
    setLevelId('');
    setMessage('');
  };

  // ==========================================
  // DEACTIVATE STUDENT
  // ==========================================

  const remove = async id => {
    if (!window.confirm('Deactivate this student record?')) return;

    try {
      await api.delete(`/students/${id}`);

      await load();

      showMessage('Student deactivated successfully.', 'success');
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
          'Could not deactivate student.',
        'error'
      );
    }
  };

  // ==========================================
  // FORM FIELD UPDATES
  // ==========================================

  const updateField = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  };

  const inputClass = 'field';

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="animate-fade-in space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            School administration
          </span>

          <h1 className="page-title mb-1">Manage Students</h1>

          <p className="text-sm text-slate-500">
            Register students and manage existing student records.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-blue-100 bg-white px-4 py-3 shadow-sm">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 font-bold text-[#173b70]">
            {students.length}
          </span>

          <div>
            <p className="text-xs text-slate-500">Student records</p>
            <p className="text-sm font-bold text-[#173b70]">Total loaded</p>
          </div>
        </div>
      </div>

      {/* REGISTRATION FORM */}

      <form
        onSubmit={save}
        className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-[#173b70] to-blue-700 px-5 py-5 text-white md:px-7">
          <div>
            <h2 className="text-lg font-extrabold">
              {editing ? 'Edit Student Information' : 'Student Registration'}
            </h2>

            <p className="mt-1 text-xs text-blue-100">
              Enter student, parent and academic information.
            </p>
          </div>

          <span className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold">
            {editing ? 'EDIT MODE' : 'NEW REGISTRATION'}
          </span>
        </div>

        <div className="space-y-8 p-5 md:p-7">

          {/* PERSONAL INFORMATION */}

          <section>
            <h3 className="text-sm font-extrabold text-[#173b70]">
              Personal Information
            </h3>

            <p className="mb-5 mt-1 text-xs text-slate-400">
              Student identity and personal details.
            </p>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={inputClass}
                placeholder="First name *"
                value={form.first_name}
                onChange={e => updateField('first_name', e.target.value)}
                maxLength={80}
                required
              />

              <input
                className={inputClass}
                placeholder="Last name *"
                value={form.last_name}
                onChange={e => updateField('last_name', e.target.value)}
                maxLength={80}
                required
              />

              <select
                className={inputClass}
                value={form.gender}
                onChange={e => updateField('gender', e.target.value)}
                required
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Date of Birth *
                </label>

                <input
                  className={inputClass}
                  type="date"
                  value={form.date_of_birth}
                  max={today}
                  onChange={e => updateField('date_of_birth', e.target.value)}
                  required
                />
              </div>
            </div>
          </section>

          {/* PARENT INFORMATION */}

          <section className="border-t border-slate-100 pt-6">
            <h3 className="text-sm font-extrabold text-[#173b70]">
              Parent and Guardian Information
            </h3>

            <p className="mb-5 mt-1 text-xs text-slate-400">
              Provide available parent and guardian contact details.
            </p>

            <div className="grid gap-5 lg:grid-cols-2">

              {/* FATHER */}

              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                <h4 className="mb-4 text-sm font-bold text-[#173b70]">
                  Father's Information
                </h4>

                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="Father's full name"
                    value={form.father_name}
                    onChange={e => updateField('father_name', e.target.value)}
                    maxLength={120}
                  />

                  <input
                    className={inputClass}
                    type="tel"
                    inputMode="numeric"
                    placeholder="Father's phone (0781234567)"
                    value={form.father_phone}
                    onChange={e => updateField('father_phone', cleanPhone(e.target.value))}
                    maxLength={10}
                  />
                </div>
              </div>

              {/* MOTHER */}

              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                <h4 className="mb-4 text-sm font-bold text-[#173b70]">
                  Mother's Information
                </h4>

                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="Mother's full name"
                    value={form.mother_name}
                    onChange={e => updateField('mother_name', e.target.value)}
                    maxLength={120}
                  />

                  <input
                    className={inputClass}
                    type="tel"
                    inputMode="numeric"
                    placeholder="Mother's phone (0781234567)"
                    value={form.mother_phone}
                    onChange={e => updateField('mother_phone', cleanPhone(e.target.value))}
                    maxLength={10}
                  />
                </div>
              </div>

              {/* GUARDIAN */}

              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                <h4 className="mb-4 text-sm font-bold text-[#173b70]">
                  Guardian's Information
                </h4>

                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="Guardian's full name"
                    value={form.guardian_name}
                    onChange={e => updateField('guardian_name', e.target.value)}
                    maxLength={120}
                  />

                  <input
                    className={inputClass}
                    type="tel"
                    inputMode="numeric"
                    placeholder="Guardian's phone (0781234567)"
                    value={form.guardian_phone}
                    onChange={e => updateField('guardian_phone', cleanPhone(e.target.value))}
                    maxLength={10}
                  />
                </div>
              </div>

              {/* PRIMARY CONTACT */}

              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                <h4 className="mb-2 text-sm font-bold text-[#173b70]">
                  Primary WhatsApp Contact *
                </h4>

                <p className="mb-4 text-xs leading-5 text-slate-500">
                  Select the one parent or guardian who should receive
                  school WhatsApp notifications.
                </p>

                <select
                  className={inputClass}
                  value={form.primary_whatsapp_contact}
                  onChange={e =>
                    updateField('primary_whatsapp_contact', e.target.value)
                  }
                  required
                >
                  <option value="father">Father</option>
                  <option value="mother">Mother</option>
                  <option value="guardian">Guardian</option>
                </select>

                <p className="mt-3 text-xs text-orange-700">
                  The selected contact must have a valid 10-digit phone number starting with 07.
                </p>
              </div>
            </div>
          </section>

          {/* LOCATION */}

          <section className="border-t border-slate-100 pt-6">
            <h3 className="text-sm font-extrabold text-[#173b70]">
              Student Home Location
            </h3>

            <p className="mb-5 mt-1 text-xs text-slate-400">
              Select the student's current administrative location in Rwanda.
              Province and district are required. Sector is optional.
            </p>

            {locationLoading && (
              <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                Loading Rwanda locations...
              </p>
            )}

            {locationError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {locationError}
                <p className="mt-1 text-xs">
                  Please refresh the page and try again.
                </p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Province *
                </label>

                <select
                  className={inputClass}
                  value={form.province}
                  required
                  disabled={locationLoading || !!locationError}
                  onChange={e => {
                    setForm(previous => ({
                      ...previous,
                      province: e.target.value,
                      district: '',
                      sector: ''
                    }));
                  }}
                >
                  <option value="">Select province *</option>

                  {locations.map(province => (
                    <option key={province.name} value={province.name}>
                      {province.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  District *
                </label>

                <select
                  className={inputClass}
                  value={form.district}
                  required
                  disabled={
                    !form.province ||
                    locationLoading ||
                    !!locationError
                  }
                  onChange={e => {
                    setForm(previous => ({
                      ...previous,
                      district: e.target.value,
                      sector: ''
                    }));
                  }}
                >
                  <option value="">Select district *</option>

                  {districtOptions.map(district => (
                    <option key={district.name} value={district.name}>
                      {district.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Sector (Optional)
                </label>

                <select
                  className={inputClass}
                  value={form.sector}
                  disabled={!form.district || !!locationError}
                  onChange={e => updateField('sector', e.target.value)}
                >
                  <option value="">Select sector (optional)</option>

                  {sectorOptions.map(sector => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <input
                className={inputClass}
                placeholder="Additional address details (optional)"
                value={form.address}
                onChange={e => updateField('address', e.target.value)}
                maxLength={255}
              />
            </div>
          </section>

          {/* ACADEMIC INFORMATION */}

          <section className="border-t border-slate-100 pt-6">
            <h3 className="text-sm font-extrabold text-[#173b70]">
              Academic Information
            </h3>

            <p className="mb-5 mt-1 text-xs text-slate-400">
              Select the academic year, level and combination.
            </p>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <select
                className={inputClass}
                value={form.academic_year_id}
                onChange={e => updateField('academic_year_id', e.target.value)}
                required
              >
                <option value="">Select academic year *</option>

                {years.map(year => (
                  <option key={year.id} value={year.id}>
                    {year.year_name}
                  </option>
                ))}
              </select>

              <select
                className={inputClass}
                value={levelId}
                onChange={e => {
                  setLevelId(e.target.value);
                  updateField('combination_id', '');
                }}
              >
                <option value="">Select level</option>

                {levels.map(level => (
                  <option key={level.id} value={level.id}>
                    {level.level_name}
                  </option>
                ))}
              </select>

              <select
                className={inputClass}
                value={form.combination_id}
                onChange={e => updateField('combination_id', e.target.value)}
                required
              >
                <option value="">Select combination *</option>

                {combinations.map(combination => (
                  <option key={combination.id} value={combination.id}>
                    {combination.combination_name}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* FORM ACTIONS */}

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-6">
            <button
              type="submit"
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving || locationLoading || !!locationError}
            >
              {saving
                ? 'Saving...'
                : editing
                  ? 'Update Student'
                  : 'Save Student'}
            </button>

            {editing && (
              <button
                type="button"
                className="btn-secondary"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>

          {/* FEEDBACK */}

          {message && (
            <p
              className={`rounded-xl border p-3 text-sm font-medium ${
                messageType === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : messageType === 'success'
                    ? 'border-green-200 bg-green-50 text-green-700'
                    : 'border-blue-100 bg-blue-50 text-slate-700'
              }`}
              role="status"
            >
              {message}
            </p>
          )}
        </div>
      </form>

      {/* STUDENT SEARCH */}

      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="font-extrabold text-[#173b70]">
            Student Directory
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Search for registered students.
          </p>
        </div>

        <input
          className="field"
          placeholder="Search students..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </section>

      {/* STUDENT TABLE */}

      <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 px-5 py-5">
          <div>
            <h2 className="font-extrabold text-[#173b70]">
              Registered Students
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Student information and available actions.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
            {students.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead>
              <tr className="bg-[#edf4ff] text-xs uppercase tracking-wider text-[#173b70]">
                <th className="px-5 py-4 font-extrabold">Admission</th>
                <th className="px-5 py-4 font-extrabold">Student Name</th>
                <th className="px-5 py-4 font-extrabold">Level</th>
                <th className="px-5 py-4 font-extrabold">Combination</th>
                <th className="px-5 py-4 text-center font-extrabold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {students.map(student => (
                <tr
                  className="border-t border-slate-100 transition-colors hover:bg-blue-50/60"
                  key={student.id}
                >
                  <td className="px-5 py-4">
                    <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {student.admission_number}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-800">
                    {student.first_name} {student.last_name}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {student.level_name || '—'}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {student.combination_name || '—'}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-center">
                    <button
                      type="button"
                      className="mr-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-600 hover:text-white"
                      onClick={() => edit(student)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-600 hover:text-white"
                      onClick={() => remove(student.id)}
                    >
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))}

              {students.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center">
                    <p className="font-bold text-slate-700">
                      No students found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try another search or register a student.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
