
import { useState } from 'react';
import {
  Wallet,
  Phone,
  UserRound,
  CalendarDays,
  Search,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';

import api, { getResponseData } from '../services/api';

const translations = {
  rw: {
    title: 'Amasezerano yo kwishyura',
    description: 'Niba mutarashoboye kwishyura amafaranga ya Mines, mushobora gusaba ishuri kubemerera kwishyura ku yandi matariki.',
    phone: 'Nimero ya telefoni y’umubyeyi',
    admission: 'Nimero y’umunyeshuri',
    verify: 'Emeza umunyeshuri',
    add: 'Ongeraho undi munyeshuri',
    verified: 'Umunyeshuri yemejwe',
    year: 'Umwaka w’amashuri',
    term: 'Igihembwe',
    category: 'Icyiciro cyo kwishyura',
    mines: 'Mines',
    tickets: 'Amatike',
    trips: 'Ingendo',
    materials: 'Ibikoresho',
    other: 'Ibindi',
    date: 'Itariki mwemera kwishyuriraho',
    submit: 'Ohereza amasezerano',
    remove: 'Kuraho',
    empty: 'Banza wemeze nibura umunyeshuri umwe.',
    success: 'Amasezerano yoherejwe neza. Tegereza igisubizo cy’ubuyobozi bw’ishuri.',
    verifyError: 'Ntabwo umunyeshuri yemejwe. Ongera urebe nimero n’amakuru watanze.',
    submitError: 'Habaye ikibazo mu kohereza amasezerano.',
    required: 'Uzuza ibisabwa byose.',
    invalidPhone: 'Andika nimero ya telefoni yo mu Rwanda itangizwa na +250.',
    noYearTerm: 'Banza uhitemo umwaka w’amashuri n’igihembwe hejuru.',
    pending: 'Amasezerano yawe azabanza gusuzumwa n’ubuyobozi.',
    privacy: 'Amakuru y’umunyeshuri azerekanwa nyuma yo kugenzura nimero ye na telefoni y’umubyeyi.',
    loading: 'Tegereza...',
    studentExists: 'Uyu munyeshuri yamaze kongerwamo.',
    selectCategory: 'Hitamo icyiciro',
    selectDate: 'Hitamo itariki',
    agreementStudents: 'Abanyeshuri mwemeje',
    phonePlaceholder: '+2507XXXXXXXX',
    admissionPlaceholder: 'Urugero: 2026/001',
  },

  en: {
    title: 'Parent Payment Agreement',
    description: 'If you cannot complete the Mines payment now, you can request permission from the school to pay on a promised date.',
    phone: 'Parent mobile number',
    admission: 'Student admission number',
    verify: 'Verify student',
    add: 'Add another student',
    verified: 'Student verified',
    year: 'Academic year',
    term: 'Academic term',
    category: 'Payment category',
    mines: 'Mines',
    tickets: 'Tickets',
    trips: 'Trips',
    materials: 'Materials',
    other: 'Other',
    date: 'Promised payment date',
    submit: 'Submit agreement',
    remove: 'Remove',
    empty: 'Verify at least one student first.',
    success: 'Your agreement was submitted successfully. Please wait for the school administration to review it.',
    verifyError: 'Student verification failed. Please check the admission number and parent phone.',
    submitError: 'Something went wrong while submitting your agreement.',
    required: 'Please complete all required fields.',
    invalidPhone: 'Enter a valid Rwanda mobile number beginning with +250.',
    noYearTerm: 'Please select an academic year and term above first.',
    pending: 'Your agreement will be reviewed by the school administration.',
    privacy: 'Student information is displayed only after checking the admission number and parent phone.',
    loading: 'Please wait...',
    studentExists: 'This student has already been added.',
    selectCategory: 'Select payment category',
    selectDate: 'Select a date',
    agreementStudents: 'Verified students',
    phonePlaceholder: '+2507XXXXXXXX',
    admissionPlaceholder: 'Example: 2026/001',
  },

  fr: {
    title: 'Accord de paiement des parents',
    description: 'Si vous ne pouvez pas payer les frais de Mines maintenant, vous pouvez demander à l’école de vous autoriser à payer à une date promise.',
    phone: 'Numéro de téléphone du parent',
    admission: 'Numéro d’admission de l’élève',
    verify: 'Vérifier l’élève',
    add: 'Ajouter un autre élève',
    verified: 'Élève vérifié',
    year: 'Année scolaire',
    term: 'Trimestre',
    category: 'Catégorie de paiement',
    mines: 'Mines',
    tickets: 'Billets',
    trips: 'Voyages',
    materials: 'Fournitures',
    other: 'Autre',
    date: 'Date de paiement promise',
    submit: 'Envoyer la demande',
    remove: 'Supprimer',
    empty: 'Veuillez d’abord vérifier au moins un élève.',
    success: 'Votre demande a été envoyée. Veuillez attendre la réponse de l’administration.',
    verifyError: 'La vérification a échoué. Vérifiez le numéro d’admission et le téléphone du parent.',
    submitError: 'Une erreur est survenue lors de l’envoi de votre demande.',
    required: 'Veuillez remplir tous les champs obligatoires.',
    invalidPhone: 'Entrez un numéro mobile rwandais valide commençant par +250.',
    noYearTerm: 'Veuillez d’abord sélectionner une année scolaire et un trimestre.',
    pending: 'Votre demande sera examinée par l’administration.',
    privacy: 'Les informations de l’élève ne sont affichées qu’après vérification du numéro d’admission et du téléphone du parent.',
    loading: 'Veuillez patienter...',
    studentExists: 'Cet élève a déjà été ajouté.',
    selectCategory: 'Choisir une catégorie',
    selectDate: 'Choisir une date',
    agreementStudents: 'Élèves vérifiés',
    phonePlaceholder: '+2507XXXXXXXX',
    admissionPlaceholder: 'Exemple : 2026/001',
  }
};

function normalizePhone(phone) {
  let value = phone.replace(/[\s()-]/g, '');

  if (value.startsWith('0')) {
    value = `+250${value.substring(1)}`;
  } else if (value.startsWith('250')) {
    value = `+${value}`;
  } else if (value.startsWith('7')) {
    value = `+250${value}`;
  }

  return /^\+2507\d{8}$/.test(value) ? value : null;
}

function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function ParentPaymentAgreement({
  language = 'rw',
  yearId,
  termId
}) {
  const t = translations[language] || translations.rw;

  const [parentPhone, setParentPhone] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [students, setStudents] = useState([]);
  const [paymentCategory, setPaymentCategory] = useState('mines');
  const [promisedDate, setPromisedDate] = useState('');
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const normalizedPhone = normalizePhone(parentPhone);

  async function verifyStudent(event) {
    event.preventDefault();
    setMessage('');

    if (!yearId || !termId) {
      setMessage(t.noYearTerm);
      setMessageType('error');
      return;
    }

    if (!normalizedPhone) {
      setMessage(t.invalidPhone);
      setMessageType('error');
      return;
    }

    if (!admissionNumber.trim()) {
      setMessage(t.required);
      setMessageType('error');
      return;
    }

    setLoadingVerify(true);

    try {
      const response = await api.post(
        '/public/parent-agreements/verify-student',
        {
          admission_number: admissionNumber.trim(),
          parent_phone: normalizedPhone,
          academic_year_id: Number(yearId),
          term_id: Number(termId)
        }
      );

      const data = getResponseData(response);
      const student = data?.student;
      const token = data?.verification_token;

      if (!student || !token) {
        throw new Error('Invalid verification response.');
      }

      const exists = students.some(
        item =>
          item.student.admission_number === student.admission_number
      );

      if (exists) {
        setMessage(t.studentExists);
        setMessageType('error');
        return;
      }

      setStudents(previous => [
        ...previous,
        { student, token }
      ]);

      setAdmissionNumber('');
      setMessage(data.message || t.verified);
      setMessageType('success');

    } catch (error) {
      setMessage(
        error.response?.data?.message || t.verifyError
      );
      setMessageType('error');
    } finally {
      setLoadingVerify(false);
    }
  }

  function removeStudent(admission) {
    setStudents(previous =>
      previous.filter(
        item => item.student.admission_number !== admission
      )
    );
  }

  async function submitAgreement(event) {
    event.preventDefault();
    setMessage('');

    if (!yearId || !termId) {
      setMessage(t.noYearTerm);
      setMessageType('error');
      return;
    }

    if (!normalizedPhone) {
      setMessage(t.invalidPhone);
      setMessageType('error');
      return;
    }

    if (!students.length || !promisedDate || !paymentCategory) {
      setMessage(t.required);
      setMessageType('error');
      return;
    }

    if (promisedDate < localDate()) {
      setMessage(t.required);
      setMessageType('error');
      return;
    }

    setLoadingSubmit(true);

    try {
      const response = await api.post(
        '/public/parent-agreements',
        {
          parent_phone: normalizedPhone,
          promised_payment_date: promisedDate,
          payment_category: paymentCategory,
          verification_tokens: students.map(item => item.token)
        }
      );

      const data = getResponseData(response);

      setStudents([]);
      setAdmissionNumber('');
      setPromisedDate('');
      setMessage(data?.message || t.success);
      setMessageType('success');

    } catch (error) {
      setMessage(
        error.response?.data?.message || t.submitError
      );
      setMessageType('error');
    } finally {
      setLoadingSubmit(false);
    }
  }

  return (
    <section
      id="parent-payment-agreement"
      className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm"
    >
      <div className="bg-[#142B59] p-6 text-white md:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/10 p-3 text-orange-400">
            <Wallet size={26} />
          </div>

          <div>
            <h2 className="text-2xl font-black">
              {t.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
              {t.description}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-5 md:p-8">

        <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
          <ShieldCheck size={21} className="mt-0.5 shrink-0" />
          <p>{t.privacy}</p>
        </div>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
              messageType === 'success'
                ? 'border-green-200 bg-green-50 text-green-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {messageType === 'success'
              ? <CheckCircle2 size={20} className="shrink-0" />
              : <AlertCircle size={20} className="shrink-0" />
            }
            <p>{message}</p>
          </div>
        )}

        <form onSubmit={verifyStudent} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.phone}
            </label>

            <div className="relative">
              <Phone
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
              />

              <input
                type="tel"
                value={parentPhone}
                onChange={event => setParentPhone(event.target.value)}
                placeholder={t.phonePlaceholder}
                autoComplete="tel"
                maxLength={16}
                required
                className="field h-12 w-full rounded-xl border-slate-200 pl-12"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.admission}
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <UserRound
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
                />

                <input
                  type="text"
                  value={admissionNumber}
                  onChange={event => setAdmissionNumber(event.target.value)}
                  placeholder={t.admissionPlaceholder}
                  maxLength={50}
                  required
                  className="field h-12 w-full rounded-xl border-slate-200 pl-12"
                />
              </div>

              <button
                type="submit"
                disabled={loadingVerify || !yearId || !termId}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#142B59] px-6 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingVerify
                  ? t.loading
                  : <><Search size={18} /> {t.verify}</>
                }
              </button>
            </div>
          </div>

        </form>

        {students.length > 0 && (
          <div className="rounded-xl border border-green-200 bg-green-50/60 p-4">
            <h3 className="mb-4 flex items-center gap-2 font-black text-green-800">
              <CheckCircle2 size={19} />
              {t.agreementStudents} ({students.length})
            </h3>

            <div className="space-y-3">
              {students.map(item => (
                <div
                  key={item.student.admission_number}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-white p-4"
                >
                  <div>
                    <p className="font-bold text-[#142B59]">
                      {item.student.first_name} {item.student.last_name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.student.admission_number}
                      {' • '}
                      {item.student.combination_name}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeStudent(item.student.admission_number)}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                    {t.remove}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={submitAgreement} className="space-y-5">

          <div className="grid gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                {t.category}
              </label>

              <select
                value={paymentCategory}
                onChange={event => setPaymentCategory(event.target.value)}
                className="field h-12 w-full rounded-xl border-slate-200"
                required
              >
                <option value="mines">{t.mines}</option>
                <option value="tickets">{t.tickets}</option>
                <option value="trips">{t.trips}</option>
                <option value="materials">{t.materials}</option>
                <option value="other">{t.other}</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                {t.date}
              </label>

              <div className="relative">
                <CalendarDays
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
                />

                <input
                  type="date"
                  value={promisedDate}
                  onChange={event => setPromisedDate(event.target.value)}
                  min={localDate()}
                  required
                  className="field h-12 w-full rounded-xl border-slate-200 pl-12"
                />
              </div>
            </div>

          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            {students.length === 0
              ? t.empty
              : t.pending
            }
          </div>

          <button
            type="submit"
            disabled={loadingSubmit || students.length === 0}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {loadingSubmit
              ? t.loading
              : <><Send size={18} /> {t.submit}</>
            }
          </button>

        </form>

      </div>
    </section>
  );
}
