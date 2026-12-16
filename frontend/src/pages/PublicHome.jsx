
import { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  CalendarDays,
  MapPin,
  Wallet,
  Languages,
  School,
  Megaphone,
  Mail,
  Globe,
  Package,
  Instagram,
  MessageCircle,
  Info,
  ExternalLink,
  CheckCircle2,
  UserRound,
  Phone,
  ShieldCheck,
  Plus,
  Trash2,
  Send,
  Newspaper,
  FileText,
  Upload,
  Download,
  RefreshCw,
  X
} from 'lucide-react';

import api, { getResponseData } from '../services/api';

const MAX_LETTER_SIZE = 5 * 1024 * 1024;

const ALLOWED_LETTER_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png'
];

const translations = {
  rw: {
    welcome: 'Murakaza neza ku ishuri ryacu',
    title: 'Sisitemu yo',
    titleHighlight: "Gucunga Amakuru y'Ishuri",
    description: "Menya amakuru y'ishuri, ibisabwa mu gihembwe, amatike n'amakuru agezweho.",
    students: 'Abanyeshuri',
    levels: "Inzego z'amashuri",
    combinations: "Amahitamo y'amasomo",
    academic: "Amakuru y'amasomo",
    academicYear: "Umwaka w'amashuri",
    term: 'Igihembwe',
    materials: 'Ibikoresho bisabwa',
    materialsDescription: 'Ibikoresho bisabwa n’amafaranga yabyo muri iki gihembwe.',
    nextMaterials: 'Inyandiko y’ibikoresho byo mu gihembwe gitaha',
    nextMaterialsDescription: 'Reba kandi ukuremo inyandiko y’ibikoresho bizakenerwa mu gihembwe gitaha.',
    noNextMaterials: 'Nta nyandiko y’ibikoresho byo mu gihembwe gitaha irashyirwaho.',
    nextMaterialsAvailable: 'Inyandiko irahari',
    downloadPdf: 'Kuramo PDF',
    refreshDocument: 'Ongera urebe',
    uploadedOn: 'Yashyizweho ku wa',
    fileSize: 'Ingano ya dosiye',
    documentLoadError: 'Ntibyashobotse kubona inyandiko. Ongera ugerageze.',
    downloadError: 'Ntibyashobotse gukuramo inyandiko.',
    ticket: "Amatike y'ingendo",
    ticketDescription: "Amafaranga y'urugendo bitewe n'aho umunyeshuri agana.",
    location: 'Aho agana',
    amount: 'Amafaranga',
    free: 'Ubuntu',
    announcements: 'Amatangazo',
    announcementsDescription: 'Amakuru n’amatangazo atangwa n’ishuri.',
    noAnnouncements: 'Nta matangazo ahari ubu.',
    contact: 'Twandikire',
    contactDescription: "Ku bindi bisobanuro, hamagara ubuyobozi bw'ishuri.",
    schoolInfo: "Amakuru y'ishuri",
    footer: 'Sisitemu yo gucunga amakuru y’ishuri',
    error: 'Habaye ikibazo mu kubona amakuru. Ongera ugerageze.',
    active: 'Birakora',
    upcoming: 'Biraza',
    completed: 'Byarangiye',
    noMaterials: 'Nta bikoresho byashyizweho kuri iki gihembwe.',
    total: 'Igiteranyo',
    selectYear: 'Hitamo umwaka',
    selectTerm: 'Hitamo igihembwe',
    material: 'Igikoresho',
    price: 'Igiciro',
    included: 'Byashyizwe mu bindi',
    priceNote: 'Ibiciro n’ibisabwa bishyirwaho n’ubuyobozi bw’ishuri.',
    separateTicket: 'Amatike y’ingendo yishyurwa ukwawo.',
    termTotal: 'Igiteranyo cy’ibikoresho',
    website: 'Urubuga rw’ishuri',
    instagram: 'Instagram',
    email: 'Imeyili',
    noTerm: 'Banza uhitemo igihembwe.',
    retry: 'Ongera ugerageze',
    viewOnly: 'Amakuru yo kureba gusa',
    paymentInfo: 'Amasezerano yo kwishyura',
    paymentDescription: 'Ababyeyi batararangiza kwishyura bashobora gutanga amasezerano agaragaza itariki bazishyuriraho.',
    currency: 'FRW',
    admission: "Nimero y'umunyeshuri",
    studentName: 'Nimero yo kwinjira cyangwa amazina y’umunyeshuri',
    nameRequired: 'Andika nimero yo kwinjira cyangwa amazina y’umunyeshuri.',
    searchStudents: 'Shakisha umunyeshuri',
    matchingStudents: 'Abanyeshuri bahuye n’amazina',
    noMatchingStudents: 'Nta munyeshuri uhuye n’amazina na telefoni byatanzwe.',
    verifySelected: 'Emeza uyu munyeshuri',
    parentPhone: 'Telefoni y’umubyeyi',
    verifyStudent: 'Emeza umunyeshuri',
    verifiedStudents: 'Abanyeshuri bemejwe',
    promisedDate: 'Itariki uteganya kwishyuriraho',
    category: 'Icyiciro cy’amafaranga',
    mines: 'Mines',
    tickets: 'Amatike',
    trips: 'Ingendo',
    other: 'Ibindi',
    materialsCategory: 'Ibikoresho',
    addStudent: 'Ongeraho undi munyeshuri',
    submitAgreement: 'Ohereza amasezerano',
    submitting: 'Ohereza birimo gukorwa...',
    remove: 'Kuraho',
    verificationSuccess: 'Umunyeshuri yemejwe neza.',
    agreementSuccess: 'Amasezerano yoherejwe neza.',
    pendingMessage: 'Amasezerano yawe yoherejwe. Tegereza ko ubuyobozi buyasuzuma.',
    phoneHint: 'Andika imibare 10 gusa ya telefoni (urugero: 0781234567).',
    admissionRequired: 'Andika nimero y’umunyeshuri.',
    phoneRequired: 'Andika nimero ya telefoni y’umubyeyi.',
    invalidPhone: 'Telefoni igomba kuba igizwe n’imibare 10 gusa.',
    dateRequired: 'Hitamo itariki uteganya kwishyuriraho.',
    studentRequired: 'Banza wemeze nibura umunyeshuri umwe.',
    verifyFirst: 'Banza wemeze umunyeshuri mbere yo kumwohereza.',
    noYearTerm: 'Banza uhitemo umwaka n’igihembwe.',
    alreadyAdded: 'Uyu munyeshuri yamaze kongerwamo.',
    readAnnouncement: 'Soma itangazo',
    noAnnouncementsTitle: 'Nta matangazo',
    currencyNote: 'Amafaranga agaragazwa muri FRW.',
    loading: 'Birimo gutegurwa...',
    agreementLetter: 'Ibaruwa y’amasezerano',
    optional: 'Ntibisabwa',
    chooseFile: 'Hitamo dosiye',
    fileTypes: 'PDF, JPG, JPEG cyangwa PNG. Ntarengwa: 5 MB.',
    invalidFileType: 'Hitamo dosiye ya PDF, JPG, JPEG cyangwa PNG.',
    fileTooLarge: 'Dosiye ntigomba kurenza 5 MB.',
    removeFile: 'Kuraho dosiye',
    noFile: 'Nta dosiye wahisemo.'
  },

  en: {
    welcome: 'Welcome to our school',
    title: 'School Information',
    titleHighlight: 'Management System',
    description: 'Discover school information, term requirements, transport tickets and latest announcements.',
    students: 'Students',
    levels: 'Academic Levels',
    combinations: 'Combinations',
    academic: 'Academic Information',
    academicYear: 'Academic Year',
    term: 'Academic Term',
    materials: 'Required Materials',
    materialsDescription: 'Required materials and their prices for the selected academic term.',
    nextMaterials: 'Next-Term Materials Collection',
    nextMaterialsDescription: 'View and download the document containing materials required for the next academic term.',
    noNextMaterials: 'The school has not uploaded the next-term materials document yet.',
    nextMaterialsAvailable: 'Document available',
    downloadPdf: 'Download PDF',
    refreshDocument: 'Refresh',
    uploadedOn: 'Uploaded on',
    fileSize: 'File size',
    documentLoadError: 'Unable to retrieve the document information. Please try again.',
    downloadError: 'Unable to download the document.',
    ticket: 'Transport Tickets',
    ticketDescription: 'Transport charges depending on the selected destination.',
    location: 'Destination',
    amount: 'Amount',
    free: 'Free',
    announcements: 'Announcements',
    announcementsDescription: 'Latest information and announcements from the school.',
    noAnnouncements: 'No announcements available at the moment.',
    contact: 'Contact Us',
    contactDescription: 'For more information, contact the school administration.',
    schoolInfo: 'School Information',
    footer: 'School Information Management System',
    error: 'Something went wrong while loading information.',
    active: 'Active',
    upcoming: 'Upcoming',
    completed: 'Completed',
    noMaterials: 'No materials have been configured for this term.',
    total: 'Total',
    selectYear: 'Select year',
    selectTerm: 'Select term',
    material: 'Material',
    price: 'Price',
    included: 'Included',
    priceNote: 'Prices and requirements are configured by the school administration.',
    separateTicket: 'Transport tickets are paid separately.',
    termTotal: 'Total material cost',
    website: 'School website',
    instagram: 'Instagram',
    email: 'Email',
    noTerm: 'Please select an academic term.',
    retry: 'Try again',
    viewOnly: 'View-only information',
    paymentInfo: 'Payment Agreement',
    paymentDescription: 'Parents who have not completed their payments can submit an agreement with their expected payment date.',
    currency: 'FRW',
    admission: 'Student Admission Number',
    studentName: 'Admission Number or Student Name',
    nameRequired: 'Enter an admission number or student name.',
    searchStudents: 'Search Students',
    matchingStudents: 'Matching Students',
    noMatchingStudents: 'No students matched the name and parent phone number.',
    verifySelected: 'Verify This Student',
    parentPhone: 'Parent Phone Number',
    verifyStudent: 'Verify Student',
    verifiedStudents: 'Verified Students',
    promisedDate: 'Expected Payment Date',
    category: 'Payment Category',
    mines: 'Mines',
    tickets: 'Tickets',
    trips: 'Trips',
    other: 'Other',
    materialsCategory: 'Materials',
    addStudent: 'Add Another Student',
    submitAgreement: 'Submit Agreement',
    submitting: 'Submitting...',
    remove: 'Remove',
    verificationSuccess: 'Student verified successfully.',
    agreementSuccess: 'Payment agreement submitted successfully.',
    pendingMessage: 'Your agreement has been submitted and is awaiting review.',
    phoneHint: 'Enter exactly 10 digits (for example: 0781234567).',
    admissionRequired: 'Enter the student admission number.',
    phoneRequired: 'Enter the parent phone number.',
    invalidPhone: 'The phone number must contain exactly 10 digits.',
    dateRequired: 'Select your expected payment date.',
    studentRequired: 'Verify at least one student first.',
    verifyFirst: 'Verify the student before submitting.',
    noYearTerm: 'Select an academic year and term first.',
    alreadyAdded: 'This student has already been added.',
    readAnnouncement: 'Read announcement',
    noAnnouncementsTitle: 'No announcements',
    currencyNote: 'Amounts are displayed in FRW.',
    loading: 'Loading...',
    agreementLetter: 'Agreement letter',
    optional: 'Optional',
    chooseFile: 'Choose file',
    fileTypes: 'PDF, JPG, JPEG or PNG. Maximum size: 5 MB.',
    invalidFileType: 'Choose a PDF, JPG, JPEG or PNG file.',
    fileTooLarge: 'The file must not exceed 5 MB.',
    removeFile: 'Remove file',
    noFile: 'No file selected.'
  },

  fr: {
    welcome: 'Bienvenue dans notre école',
    title: 'Système de Gestion',
    titleHighlight: 'des Informations Scolaires',
    description: 'Découvrez les informations scolaires, les fournitures, les billets et les dernières annonces.',
    students: 'Élèves',
    levels: 'Niveaux scolaires',
    combinations: 'Options',
    academic: 'Informations académiques',
    academicYear: 'Année scolaire',
    term: 'Trimestre',
    materials: 'Fournitures requises',
    materialsDescription: 'Fournitures requises et leurs prix pour le trimestre sélectionné.',
    nextMaterials: 'Collecte des fournitures du prochain trimestre',
    nextMaterialsDescription: 'Consultez et téléchargez le document des fournitures nécessaires pour le prochain trimestre.',
    noNextMaterials: 'L’école n’a pas encore téléversé le document des fournitures du prochain trimestre.',
    nextMaterialsAvailable: 'Document disponible',
    downloadPdf: 'Télécharger le PDF',
    refreshDocument: 'Actualiser',
    uploadedOn: 'Téléversé le',
    fileSize: 'Taille du fichier',
    documentLoadError: 'Impossible de récupérer les informations du document. Veuillez réessayer.',
    downloadError: 'Impossible de télécharger le document.',
    ticket: 'Billets de transport',
    ticketDescription: 'Frais de transport selon la destination.',
    location: 'Destination',
    amount: 'Montant',
    free: 'Gratuit',
    announcements: 'Annonces',
    announcementsDescription: 'Dernières informations et annonces de l’école.',
    noAnnouncements: 'Aucune annonce disponible pour le moment.',
    contact: 'Contactez-nous',
    contactDescription: 'Pour plus d’informations, contactez l’administration.',
    schoolInfo: 'Informations scolaires',
    footer: 'Système de Gestion des Informations Scolaires',
    error: 'Une erreur est survenue lors du chargement des informations.',
    active: 'Actif',
    upcoming: 'À venir',
    completed: 'Terminé',
    noMaterials: 'Aucune fourniture configurée pour ce trimestre.',
    total: 'Total',
    selectYear: 'Choisir l’année',
    selectTerm: 'Choisir le trimestre',
    material: 'Fourniture',
    price: 'Prix',
    included: 'Inclus',
    priceNote: 'Les prix et les fournitures sont définis par l’administration.',
    separateTicket: 'Les billets de transport sont payés séparément.',
    termTotal: 'Coût total des fournitures',
    website: 'Site web',
    instagram: 'Instagram',
    email: 'E-mail',
    noTerm: 'Veuillez choisir un trimestre.',
    retry: 'Réessayer',
    viewOnly: 'Informations en lecture seule',
    paymentInfo: 'Accord de paiement',
    paymentDescription: 'Les parents qui n’ont pas terminé leurs paiements peuvent soumettre un accord indiquant la date prévue de paiement.',
    currency: 'FRW',
    admission: 'Numéro d’admission',
    studentName: 'Numéro d’admission ou nom de l’élève',
    nameRequired: 'Entrez un numéro d’admission ou le nom de l’élève.',
    searchStudents: 'Rechercher les élèves',
    matchingStudents: 'Élèves correspondants',
    noMatchingStudents: 'Aucun élève ne correspond au nom et au téléphone du parent.',
    verifySelected: 'Vérifier cet élève',
    parentPhone: 'Téléphone du parent',
    verifyStudent: 'Vérifier l’élève',
    verifiedStudents: 'Élèves vérifiés',
    promisedDate: 'Date prévue de paiement',
    category: 'Catégorie de paiement',
    mines: 'Mines',
    tickets: 'Billets',
    trips: 'Voyages',
    other: 'Autre',
    materialsCategory: 'Fournitures',
    addStudent: 'Ajouter un autre élève',
    submitAgreement: 'Soumettre l’accord',
    submitting: 'Envoi en cours...',
    remove: 'Retirer',
    verificationSuccess: 'Élève vérifié avec succès.',
    agreementSuccess: 'Accord de paiement envoyé avec succès.',
    pendingMessage: 'Votre accord a été envoyé et attend une vérification.',
    phoneHint: 'Entrez exactement 10 chiffres (exemple : 0781234567).',
    admissionRequired: 'Entrez le numéro d’admission.',
    phoneRequired: 'Entrez le numéro du parent.',
    invalidPhone: 'Le numéro doit contenir exactement 10 chiffres.',
    dateRequired: 'Choisissez la date prévue de paiement.',
    studentRequired: 'Vérifiez au moins un élève.',
    verifyFirst: 'Vérifiez l’élève avant de soumettre.',
    noYearTerm: 'Choisissez d’abord l’année et le trimestre.',
    alreadyAdded: 'Cet élève a déjà été ajouté.',
    readAnnouncement: 'Lire l’annonce',
    noAnnouncementsTitle: 'Aucune annonce',
    currencyNote: 'Les montants sont affichés en FRW.',
    loading: 'Chargement...',
    agreementLetter: 'Lettre d’accord',
    optional: 'Facultatif',
    chooseFile: 'Choisir un fichier',
    fileTypes: 'PDF, JPG, JPEG ou PNG. Taille maximale : 5 Mo.',
    invalidFileType: 'Choisissez un fichier PDF, JPG, JPEG ou PNG.',
    fileTooLarge: 'Le fichier ne doit pas dépasser 5 Mo.',
    removeFile: 'Supprimer le fichier',
    noFile: 'Aucun fichier sélectionné.'
  }
};

const ticketFallback = [
  { location: 'Gicumbi', amount: 0 },
  { location: 'Byumba', amount: 4500 },
  { location: 'Kigali', amount: 5500 },
  { location: 'Musanze', amount: 9000 },
  { location: 'Nyagatare', amount: 5000 }
];

const materialNames = {
  ram: 'RAM',
  buckets: 'Buckets',
  ikiyiko: 'Icyiyiko',
  ifoke: 'Ifoke',
  isahane: 'Isahane',
  igikombe: 'Igikombe',
  ph: 'PH',
  net: 'Net',
  enter_mines: 'MINES',
  decision: 'Decision',
  trip: 'Trip'
};

const schoolContacts = [
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    value: '0737788686',
    href: 'https://wa.me/250737788686',
    icon: MessageCircle,
    color: 'bg-green-500'
  },
  {
    key: 'email',
    label: 'Email',
    value: 'collegiosamztss@gmail.com',
    href: 'https://mail.google.com/mail/?view=cm&fs=1&to=collegiosamztss@gmail.com',
    icon: Mail,
    color: 'bg-blue-600'
  },
  {
    key: 'website',
    label: 'Website',
    value: 'www.csmz.com',
    href: 'https://www.csmz.com',
    icon: Globe,
    color: 'bg-orange-500'
  },
  {
    key: 'instagram',
    label: 'Instagram',
    value: '@csamzupdates__1',
    href: 'https://www.instagram.com/csamzupdates__1/',
    icon: Instagram,
    color: 'bg-pink-600'
  }
];

function unwrap(response) {
  return getResponseData(response);
}

function money(value) {
  return `${Number(value || 0).toLocaleString()} FRW`;
}

function formatFileSize(bytes) {
  const size = Number(bytes || 0);

  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatus(status, t) {
  const value = String(status || '').toLowerCase();

  if (value === 'active') return t.active;
  if (value === 'upcoming') return t.upcoming;
  if (value === 'completed') return t.completed;

  return status || '—';
}

function getTicketList(data) {
  const prices = data?.ticket_prices || data?.prices || data;

  if (Array.isArray(prices)) {
    return prices.map(item => ({
      location: item.location || item.name,
      amount: Number(item.amount ?? item.price ?? 0)
    }));
  }

  if (prices && typeof prices === 'object') {
    return Object.entries(prices).map(([location, amount]) => ({
      location,
      amount: Number(amount?.amount ?? amount?.price ?? amount ?? 0)
    }));
  }

  return ticketFallback;
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(0, 10);
}

function isValidRwandaPhone(phone) {
  return /^\d{10}$/.test(normalizePhone(phone));
}

function isAllowedLetter(file) {
  if (!file) return false;

  const extension = `.${file.name.split('.').pop().toLowerCase()}`;

  const allowedMimeTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png'
  ];

  return (
    ALLOWED_LETTER_EXTENSIONS.includes(extension) &&
    (!file.type || allowedMimeTypes.includes(file.type))
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
          <Icon size={23} />
        </div>
        <div>
          <p className="text-2xl font-black text-[#142B59]">
            {Number(value || 0).toLocaleString()}
          </p>
          <p className="text-sm font-medium text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

function ContactCard({ contact, t }) {
  const Icon = contact.icon;

  return (
    <a
      href={contact.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 transition hover:-translate-y-1 hover:bg-white/15"
    >
      <div className={`rounded-xl p-3 text-white ${contact.color}`}>
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-blue-100">
          {contact.key === 'email' ? t.email :
            contact.key === 'website' ? t.website :
              contact.key === 'instagram' ? t.instagram : 'WhatsApp'}
        </p>
        <p className="truncate font-semibold text-white">{contact.value}</p>
      </div>

      <ExternalLink size={16} className="text-blue-200 transition group-hover:translate-x-1" />
    </a>
  );
}

export default function PublicHome() {
  const [language, setLanguage] = useState('rw');

  const [academic, setAcademic] = useState({
    years: [],
    terms: [],
    levels: []
  });

  const [statistics, setStatistics] = useState({});
  const [materials, setMaterials] = useState([]);
  const [ticketPrices, setTicketPrices] = useState(ticketFallback);
  const [totalMaterialAmount, setTotalMaterialAmount] = useState(0);

  // Next-Term Materials Collection document
  const [nextTermDocument, setNextTermDocument] = useState(null);
  const [loadingNextTermDocument, setLoadingNextTermDocument] = useState(true);
  const [downloadingNextTermDocument, setDownloadingNextTermDocument] = useState(false);
  const [nextTermDocumentError, setNextTermDocumentError] = useState('');

  const [yearId, setYearId] = useState('');
  const [termId, setTermId] = useState('');

  const [loadingAcademic, setLoadingAcademic] = useState(true);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [error, setError] = useState('');

  const [parentPhone, setParentPhone] = useState('');
  const [studentName, setStudentName] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [promisedDate, setPromisedDate] = useState('');
  const [paymentCategory, setPaymentCategory] = useState('mines');
  const [verifiedStudents, setVerifiedStudents] = useState([]);
  const [agreementLetter, setAgreementLetter] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyingEnrollmentId, setVerifyingEnrollmentId] = useState(null);
  const [submittingAgreement, setSubmittingAgreement] = useState(false);
  const [agreementMessage, setAgreementMessage] = useState('');
  const [agreementError, setAgreementError] = useState('');

  const [announcements, setAnnouncements] = useState([]);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  const t = translations[language];

  const today = new Date().toLocaleDateString('en-CA');

  const selectedYear = academic.years.find(
    year => String(year.id) === String(yearId)
  );

  const filteredTerms = useMemo(() => {
    return academic.terms.filter(term =>
      !yearId || String(term.academic_year_id) === String(yearId)
    );
  }, [academic.terms, yearId]);

  const selectedTerm = academic.terms.find(
    term => String(term.id) === String(termId)
  );

  // Load the latest Next-Term Materials Collection document.
  const loadNextTermDocument = async () => {
    try {
      setLoadingNextTermDocument(true);
      setNextTermDocumentError('');

      const response = await api.get('/public/next-term-materials');
      const data = unwrap(response);

      setNextTermDocument(
        data?.available && data?.document
          ? data.document
          : null
      );
    } catch (err) {
      setNextTermDocument(null);
      setNextTermDocumentError(t.documentLoadError);
    } finally {
      setLoadingNextTermDocument(false);
    }
  };

  useEffect(() => {
    loadNextTermDocument();
  }, []);

  // Download the current PDF document.
  const downloadNextTermDocument = async () => {
    try {
      setDownloadingNextTermDocument(true);
      setNextTermDocumentError('');

      const response = await api.get(
        '/public/next-term-materials/download',
        {
          responseType: 'blob'
        }
      );

      const blob = new Blob([response.data], {
        type: 'application/pdf'
      });

      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = objectUrl;
      link.download = nextTermDocument?.original_name || 'next-term-materials.pdf';

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setNextTermDocumentError(
        err.response?.data?.message || t.downloadError
      );
    } finally {
      setDownloadingNextTermDocument(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function loadAcademic() {
      try {
        setLoadingAcademic(true);

        const response = await api.get('/public/academic');
        const data = unwrap(response);

        if (!mounted) return;

        const years = data?.years || [];
        const terms = data?.terms || [];
        const levels = data?.levels || [];

        setAcademic({ years, terms, levels });

        const activeYear = years.find(year => year.status === 'active') || years[0];

        const activeTerm = terms.find(term =>
          term.status === 'active' &&
          (!activeYear || String(term.academic_year_id) === String(activeYear.id))
        ) || terms.find(term =>
          !activeYear || String(term.academic_year_id) === String(activeYear.id)
        );

        setYearId(activeYear ? String(activeYear.id) : '');
        setTermId(activeTerm ? String(activeTerm.id) : '');
      } catch (err) {
        if (mounted) setError(translations.en.error);
      } finally {
        if (mounted) setLoadingAcademic(false);
      }
    }

    loadAcademic();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadStatistics() {
      try {
        const response = await api.get('/public/statistics');
        const data = unwrap(response);
        if (mounted) setStatistics(data || {});
      } catch (err) {
        // Statistics are optional.
      }
    }

    loadStatistics();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadMaterials() {
      if (!termId) {
        setMaterials([]);
        setTotalMaterialAmount(0);
        return;
      }

      try {
        setLoadingMaterials(true);

        const response = await api.get(`/public/materials/${termId}`);
        const data = unwrap(response);

        if (mounted) {
          setMaterials(
            Array.isArray(data?.material_details)
              ? data.material_details
              : []
          );

          setTotalMaterialAmount(Number(data?.total_material_amount || 0));
        }
      } catch (err) {
        if (mounted) {
          setMaterials([]);
          setTotalMaterialAmount(0);
        }
      } finally {
        if (mounted) setLoadingMaterials(false);
      }
    }

    loadMaterials();

    return () => {
      mounted = false;
    };
  }, [termId]);

  useEffect(() => {
    let mounted = true;

    async function loadTickets() {
      try {
        const response = await api.get('/public/tickets');
        const data = unwrap(response);
        if (mounted) setTicketPrices(getTicketList(data));
      } catch (err) {
        if (mounted) setTicketPrices(ticketFallback);
      }
    }

    loadTickets();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadAnnouncements() {
      try {
        const response = await api.get('/public/announcements');
        const data = unwrap(response);

        if (mounted) {
          setAnnouncements(
            Array.isArray(data)
              ? data
              : data?.announcements || []
          );
        }
      } catch (err) {
        if (mounted) setAnnouncements([]);
      }
    }

    loadAnnouncements();

    return () => {
      mounted = false;
    };
  }, []);

  const studentCount = Number(
    statistics.total_students ?? statistics.students ?? statistics.student_count ?? 0
  );

  const levelCount = Number(
    statistics.total_levels ?? statistics.levels ?? academic.levels.length
  );

  const combinationCount = Number(
    statistics.total_combinations ?? statistics.combinations ?? 0
  );

  const searchStudents = async () => {
    setAgreementError('');
    setAgreementMessage('');
    setSearchResults([]);

    if (!yearId || !termId) {
      setAgreementError(t.noYearTerm);
      return;
    }

    if (!studentName.trim()) {
      setAgreementError(t.nameRequired);
      return;
    }

    if (!parentPhone.trim()) {
      setAgreementError(t.phoneRequired);
      return;
    }

    if (!isValidRwandaPhone(parentPhone)) {
      setAgreementError(t.invalidPhone);
      return;
    }

    try {
      setSearchingStudents(true);

      const response = await api.post(
        '/public/parent-agreements/verify-student',
        {
          search_value: studentName.trim(),
          parent_phone: normalizePhone(parentPhone),
          academic_year_id: Number(yearId),
          term_id: Number(termId)
        }
      );

      const data = unwrap(response);
      const matches = Array.isArray(data?.students) ? data.students : [];

      const alreadyAdded = new Set(
        verifiedStudents.map(student => Number(student.enrollment_id))
      );

      const availableMatches = matches.filter(
        student => !alreadyAdded.has(Number(student.enrollment_id))
      );

      setSearchResults(availableMatches);

      if (!availableMatches.length) {
        setAgreementError(t.noMatchingStudents);
      } else {
        setAgreementMessage(
          `${availableMatches.length} ${t.matchingStudents.toLowerCase()}.`
        );
      }
    } catch (err) {
      setAgreementError(
        err.response?.data?.message || err.message || t.error
      );
    } finally {
      setSearchingStudents(false);
    }
  };

  const verifySelectedStudent = async enrollmentId => {
    setAgreementError('');
    setAgreementMessage('');

    if (verifiedStudents.some(student =>
      Number(student.enrollment_id) === Number(enrollmentId)
    )) {
      setAgreementError(t.alreadyAdded);
      return;
    }

    try {
      setVerifying(true);
      setVerifyingEnrollmentId(enrollmentId);

      const response = await api.post(
        '/public/parent-agreements/verify-student',
        {
          enrollment_id: Number(enrollmentId),
          parent_phone: normalizePhone(parentPhone),
          academic_year_id: Number(yearId),
          term_id: Number(termId)
        }
      );

      const data = unwrap(response);
      const student = data?.student;
      const token = data?.verification_token;

      if (!student || !token) {
        throw new Error(data?.message || 'Student verification failed.');
      }

      const selected = searchResults.find(
        item => Number(item.enrollment_id) === Number(enrollmentId)
      );

      setVerifiedStudents(previous => [
        ...previous,
        {
          ...selected,
          ...student,
          enrollment_id: Number(enrollmentId),
          verification_token: token
        }
      ]);

      setSearchResults(previous => previous.filter(
        item => Number(item.enrollment_id) !== Number(enrollmentId)
      ));

      setStudentName('');
      setAgreementMessage(t.verificationSuccess);
    } catch (err) {
      setAgreementError(
        err.response?.data?.message || err.message || t.error
      );
    } finally {
      setVerifying(false);
      setVerifyingEnrollmentId(null);
    }
  };

  const removeVerifiedStudent = enrollmentId => {
    setVerifiedStudents(previous =>
      previous.filter(student =>
        Number(student.enrollment_id) !== Number(enrollmentId)
      )
    );
  };

  const handleAgreementLetter = event => {
    setAgreementError('');
    setAgreementMessage('');

    const file = event.target.files?.[0];

    if (!file) {
      setAgreementLetter(null);
      return;
    }

    if (!isAllowedLetter(file)) {
      setAgreementLetter(null);
      event.target.value = '';
      setAgreementError(t.invalidFileType);
      return;
    }

    if (file.size > MAX_LETTER_SIZE) {
      setAgreementLetter(null);
      event.target.value = '';
      setAgreementError(t.fileTooLarge);
      return;
    }

    setAgreementLetter(file);
  };

  const submitAgreement = async event => {
    event.preventDefault();

    setAgreementError('');
    setAgreementMessage('');

    if (!yearId || !termId) {
      setAgreementError(t.noYearTerm);
      return;
    }

    if (!isValidRwandaPhone(parentPhone)) {
      setAgreementError(t.invalidPhone);
      return;
    }

    if (!verifiedStudents.length) {
      setAgreementError(t.studentRequired);
      return;
    }

    if (!promisedDate) {
      setAgreementError(t.dateRequired);
      return;
    }

    if (promisedDate < today) {
      setAgreementError(t.dateRequired);
      return;
    }

    try {
      setSubmittingAgreement(true);

      const formData = new FormData();

      formData.append('parent_phone', normalizePhone(parentPhone));
      formData.append('promised_payment_date', promisedDate);
      formData.append('payment_category', paymentCategory);

      formData.append(
        'verification_tokens',
        JSON.stringify(
          verifiedStudents.map(student => student.verification_token)
        )
      );

      if (agreementLetter) {
        formData.append('agreement_letter', agreementLetter);
      }

      const response = await api.post(
        '/public/parent-agreements',
        formData
      );

      const data = unwrap(response);

      setAgreementMessage(data?.message || t.pendingMessage);
      setVerifiedStudents([]);
      setSearchResults([]);
      setStudentName('');
      setPromisedDate('');
      setPaymentCategory('mines');
      setAgreementLetter(null);

      const fileInput = document.getElementById('agreement-letter');
      if (fileInput) fileInput.value = '';

    } catch (err) {
      setAgreementError(
        err.response?.data?.message ||
        err.message ||
        t.error
      );
    } finally {
      setSubmittingAgreement(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-4">
          <a href="#" className="flex items-center gap-3">
            <div className="rounded-xl bg-[#142B59] p-2.5 text-white">
              <School size={25} />
            </div>
            <div>
              <h2 className="font-black text-[#142B59]">SIMS</h2>
              <p className="text-xs text-slate-500">{t.schoolInfo}</p>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <Languages size={19} className="text-blue-700" />
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="field h-10 w-36 rounded-xl border-blue-100 bg-white text-sm font-semibold text-[#142B59]"
              aria-label="Select language"
            >
              <option value="rw">Kinyarwanda</option>
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-grid relative overflow-hidden bg-gradient-to-br from-[#142B59] via-[#173b70] to-blue-900 text-white">
        <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-orange-400/10 blur-3xl" />

        <div className="container-page relative py-16 md:py-24">
          <div className="max-w-4xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-sm">
              <GraduationCap size={17} className="text-orange-400" />
              <span className="text-xs font-bold uppercase tracking-[.2em] text-blue-100">
                {t.welcome}
              </span>
            </div>

            <h1 className="max-w-4xl text-4xl font-black leading-tight tracking-tight md:text-6xl lg:text-7xl">
              {t.title}
              <span className="block text-orange-400">
                {t.titleHighlight}
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-blue-100 md:text-lg">
              {t.description}
            </p>

            <a
              href="#payment-agreement"
              className="group mt-9 inline-flex items-center gap-3 rounded-xl border-2 border-orange-400 bg-white px-7 py-4 font-bold text-[#142B59] shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-orange-50"
            >
              {t.paymentInfo}
            </a>
          </div>
        </div>
      </section>

      <main className="container-page space-y-14 py-12 md:py-16">

        {/* School statistics */}
        <section>
          <div className="mb-6">
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-orange-600">
              {t.schoolInfo}
            </p>
            <h2 className="mt-2 text-2xl font-black text-[#142B59] md:text-3xl">
              {t.academic}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard icon={GraduationCap} label={t.students} value={studentCount} />
            <StatCard icon={BookOpen} label={t.levels} value={levelCount} />
            <StatCard icon={GraduationCap} label={t.combinations} value={combinationCount} />
          </div>
        </section>

        {/* Academic year and term */}
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <CalendarDays size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#142B59]">{t.academic}</h2>
              <p className="text-sm text-slate-500">{t.academicYear} / {t.term}</p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <label>
              <span className="mb-2 block text-sm font-bold text-slate-700">
                {t.academicYear}
              </span>
              <select
                value={yearId}
                onChange={e => {
                  const newYearId = e.target.value;
                  setYearId(newYearId);

                  const nextTerm = academic.terms.find(term =>
                    String(term.academic_year_id) === newYearId &&
                    term.status === 'active'
                  ) || academic.terms.find(term =>
                    String(term.academic_year_id) === newYearId
                  );

                  setTermId(nextTerm ? String(nextTerm.id) : '');
                  setVerifiedStudents([]);
                  setSearchResults([]);
                  setStudentName('');
                }}
                className="field h-12 rounded-xl border-slate-200"
                disabled={loadingAcademic}
              >
                <option value="">{t.selectYear}</option>
                {academic.years.map(year => (
                  <option key={year.id} value={year.id}>
                    {year.year_name} ({getStatus(year.status, t)})
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-2 block text-sm font-bold text-slate-700">
                {t.term}
              </span>
              <select
                value={termId}
                onChange={e => {
                  setTermId(e.target.value);
                  setVerifiedStudents([]);
                  setSearchResults([]);
                  setStudentName('');
                }}
                className="field h-12 rounded-xl border-slate-200"
                disabled={!yearId || loadingAcademic}
              >
                <option value="">{t.selectTerm}</option>
                {filteredTerms.map(term => (
                  <option key={term.id} value={term.id}>
                    {term.term_name} ({getStatus(term.status, t)})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {selectedYear && selectedTerm && (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
              <span className="font-bold">{selectedYear.year_name}</span>
              <span>•</span>
              <span className="font-bold">{selectedTerm.term_name}</span>
              <span>•</span>
              {getStatus(selectedTerm.status, t)}
            </div>
          )}
        </section>

        {/* Existing term materials */}
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <Package size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#142B59]">{t.materials}</h2>
                <p className="mt-1 text-sm text-slate-500">{t.materialsDescription}</p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
              <Info size={15} />
              {t.viewOnly}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-slate-50 p-5 md:px-7">
              <div>
                <h3 className="font-black text-[#142B59]">
                  {selectedTerm?.term_name || t.term}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{t.priceNote}</p>
              </div>
              <span className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-blue-700 shadow-sm">
                {materials.length} {t.material}
              </span>
            </div>

            {loadingMaterials ? (
              <div className="flex items-center justify-center gap-3 py-12 text-slate-500">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                {t.loading}
              </div>
            ) : materials.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[450px] text-left text-sm">
                    <thead className="bg-[#142B59] text-white">
                      <tr>
                        <th className="px-5 py-4">{t.material}</th>
                        <th className="px-5 py-4 text-right">{t.price}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50">
                      {materials.map((material, index) => {
                        const key = material.material_key;
                        const price = Number(material.amount || 0);

                        return (
                          <tr key={key || index} className="transition hover:bg-blue-50/60">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                                  <BookOpen size={17} />
                                </div>
                                <span className="font-semibold capitalize text-[#142B59]">
                                  {materialNames[key] || String(key || '').replaceAll('_', ' ')}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <span className="font-bold text-[#142B59]">
                                {price === 0 ? t.included : money(price)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 bg-blue-50 p-5 sm:flex-row sm:items-center sm:justify-between md:px-7">
                  <div>
                    <p className="text-sm font-semibold text-blue-800">{t.termTotal}</p>
                    <p className="mt-1 text-xs text-blue-600">{selectedTerm?.term_name || ''}</p>
                  </div>
                  <p className="text-2xl font-black text-[#142B59]">
                    {money(totalMaterialAmount)}
                  </p>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                {termId ? t.noMaterials : t.noTerm}
              </div>
            )}
          </div>
        </section>

        {/* Next-Term Materials Collection PDF */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <FileText size={26} />
              </div>

              <div>
                <h2 className="text-2xl font-black text-[#142B59]">
                  {t.nextMaterials}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                  {t.nextMaterialsDescription}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadNextTermDocument}
              disabled={loadingNextTermDocument}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-[#142B59] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={loadingNextTermDocument ? 'animate-spin' : ''}
              />
              {t.refreshDocument}
            </button>
          </div>

          {loadingNextTermDocument ? (
            <div className="flex items-center justify-center gap-3 rounded-xl bg-slate-50 py-10 text-sm text-slate-500">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
              {t.loading}
            </div>
          ) : nextTermDocument ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-5 md:p-6">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="rounded-xl bg-white p-4 text-red-600 shadow-sm">
                    <FileText size={30} />
                  </div>

                  <div className="min-w-0">
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
                      <CheckCircle2 size={14} />
                      {t.nextMaterialsAvailable}
                    </div>

                    <h3 className="break-words font-black text-[#142B59]">
                      {nextTermDocument.original_name || 'next-term-materials.pdf'}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        {t.fileSize}: {formatFileSize(nextTermDocument.file_size)}
                      </span>

                      {nextTermDocument.uploaded_at && (
                        <span>
                          {t.uploadedOn}: {new Date(nextTermDocument.uploaded_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={downloadNextTermDocument}
                  disabled={downloadingNextTermDocument}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#142B59] px-6 py-3.5 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {downloadingNextTermDocument ? (
                    <RefreshCw size={18} className="animate-spin" />
                  ) : (
                    <Download size={18} />
                  )}

                  {downloadingNextTermDocument ? t.loading : t.downloadPdf}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-blue-200 bg-slate-50 px-5 py-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                <FileText size={28} />
              </div>

              <p className="mx-auto max-w-xl text-sm font-medium leading-6 text-slate-500">
                {t.noNextMaterials}
              </p>
            </div>
          )}

          {nextTermDocumentError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
            >
              {nextTermDocumentError}
            </div>
          )}
        </section>

        {/* Tickets */}
        <section>
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <MapPin size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#142B59]">{t.ticket}</h2>
              <p className="mt-1 text-sm text-slate-500">{t.ticketDescription}</p>
            </div>
          </div>

          <div className="mb-4 rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-800">
            <Info size={17} className="mr-2 inline" />
            {t.separateTicket}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ticketPrices.map((ticket, index) => (
              <div
                key={ticket.location || index}
                className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                    <MapPin size={22} />
                  </div>
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                    {Number(ticket.amount) === 0 ? t.free : t.amount}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-black text-[#142B59]">
                  {ticket.location}
                </h3>
                <div className="mt-2 flex items-center gap-2 text-orange-600">
                  <Wallet size={18} />
                  <span className="text-xl font-black">{money(ticket.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Parent payment agreement */}
        <section
          id="payment-agreement"
          className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
        >
          <div className="mb-6 flex items-start gap-4">
            <div className="rounded-xl bg-green-50 p-3 text-green-700">
              <Wallet size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#142B59]">
                {t.paymentInfo}
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {t.paymentDescription}
              </p>
            </div>
          </div>

          <form onSubmit={submitAgreement} className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <label>
                <span className="mb-2 block text-sm font-bold text-slate-700">
                  {t.parentPhone}
                </span>
                <div className="relative">
                  <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={parentPhone}
                    onChange={e => {
                      setParentPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setVerifiedStudents([]);
                      setSearchResults([]);
                      setStudentName('');
                      setAgreementError('');
                      setAgreementMessage('');
                    }}
                    placeholder="0781234567"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    className="field h-12 rounded-xl border-slate-200 pl-11"
                  />
                </div>
                <span className="mt-1 block text-xs text-slate-500">{t.phoneHint}</span>
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-slate-700">
                  {t.category}
                </span>
                <select
                  value={paymentCategory}
                  onChange={e => setPaymentCategory(e.target.value)}
                  className="field h-12 rounded-xl border-slate-200"
                >
                  <option value="mines">{t.mines}</option>
                  <option value="tickets">{t.tickets}</option>
                  <option value="trips">{t.trips}</option>
                  <option value="materials">{t.materialsCategory}</option>
                  <option value="other">{t.other}</option>
                </select>
              </label>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-slate-50 p-5">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck size={20} className="text-blue-700" />
                <h3 className="font-black text-[#142B59]">{t.verifyStudent}</h3>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                <label>
                  <span className="mb-2 block text-sm font-bold text-slate-700">
                    {t.studentName}
                  </span>
                  <input
                    value={studentName}
                    onChange={e => {
                      setStudentName(e.target.value);
                      setSearchResults([]);
                      setAgreementError('');
                      setAgreementMessage('');
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        searchStudents();
                      }
                    }}
                    placeholder={t.studentName}
                    className="field h-12 rounded-xl border-slate-200"
                    autoComplete="off"
                  />
                </label>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={searchStudents}
                    disabled={searchingStudents || verifying}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#142B59] px-6 font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
                  >
                    <CheckCircle2 size={18} />
                    {searchingStudents ? t.loading : t.searchStudents}
                  </button>
                </div>
              </div>

              {searchResults.length > 0 && (
                <div className="mt-5 space-y-3">
                  <h4 className="font-black text-[#142B59]">{t.matchingStudents}</h4>
                  {searchResults.map(student => (
                    <div
                      key={student.enrollment_id}
                      className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                          <UserRound size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-[#142B59]">
                            {student.first_name} {student.last_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {student.admission_number || ''}
                            {student.combination_name ? ` • ${student.combination_name}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => verifySelectedStudent(student.enrollment_id)}
                        disabled={verifying}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-700 disabled:opacity-60"
                      >
                        <ShieldCheck size={16} />
                        {verifyingEnrollmentId === student.enrollment_id
                          ? t.loading
                          : t.verifySelected}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {verifiedStudents.length > 0 && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                <h3 className="mb-4 font-black text-green-900">
                  {t.verifiedStudents} ({verifiedStudents.length})
                </h3>

                <div className="space-y-3">
                  {verifiedStudents.map(student => (
                    <div
                      key={student.enrollment_id || student.admission_number}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-white p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-green-50 p-2 text-green-700">
                          <UserRound size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-[#142B59]">
                            {student.first_name} {student.last_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {student.admission_number}
                            {student.combination_name ? ` • ${student.combination_name}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeVerifiedStudent(student.enrollment_id)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                        {t.remove}
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStudentName('');
                    setSearchResults([]);
                    setAgreementMessage('');
                  }}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-900"
                >
                  <Plus size={17} />
                  {t.addStudent}
                </button>
              </div>
            )}

            <label className="block max-w-md">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                {t.promisedDate}
              </span>
              <input
                type="date"
                required
                min={today}
                value={promisedDate}
                onChange={e => {
                  setPromisedDate(e.target.value);
                  setAgreementError('');
                  setAgreementMessage('');
                }}
                className="field h-12 rounded-xl border-slate-200"
              />
            </label>

            {/* Optional agreement letter upload */}
            <div className="max-w-xl rounded-2xl border border-blue-100 bg-slate-50 p-5">
              <div className="mb-3 flex items-center gap-2">
                <FileText size={20} className="text-blue-700" />
                <h3 className="font-black text-[#142B59]">
                  {t.agreementLetter}
                </h3>
                <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {t.optional}
                </span>
              </div>

              <p className="mb-4 text-xs leading-5 text-slate-500">
                {t.fileTypes}
              </p>

              <input
                id="agreement-letter"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleAgreementLetter}
                className="hidden"
              />

              <label
                htmlFor="agreement-letter"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-[#142B59] transition hover:border-blue-400 hover:bg-blue-50"
              >
                <Upload size={18} />
                {t.chooseFile}
              </label>

              {agreementLetter ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
                  <div className="flex min-w-0 items-center gap-2 text-green-800">
                    <FileText size={19} />
                    <span className="truncate text-sm font-semibold">
                      {agreementLetter.name}
                    </span>
                    <span className="shrink-0 text-xs">
                      ({(agreementLetter.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAgreementLetter(null);
                      const fileInput = document.getElementById('agreement-letter');
                      if (fileInput) fileInput.value = '';
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    <X size={15} />
                    {t.removeFile}
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  {t.noFile}
                </p>
              )}
            </div>

            {agreementError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
              >
                {agreementError}
              </div>
            )}

            {agreementMessage && (
              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800"
              >
                {agreementMessage}
              </div>
            )}

            {/* Agreement submit button */}
            <button
              type="submit"
              disabled={submittingAgreement}
              style={{
                backgroundColor: submittingAgreement ? '#c46b20' : '#f28c28',
                color: '#ffffff',
                WebkitTextFillColor: '#ffffff',
                opacity: submittingAgreement ? 0.75 : 1
              }}
              className="!inline-flex w-full items-center justify-center gap-2 rounded-xl !bg-orange-500 px-7 py-4 font-bold !text-white shadow-lg transition duration-300 hover:-translate-y-0.5 hover:!bg-orange-600 disabled:cursor-not-allowed md:w-auto"
            >
              <Send
                size={18}
                className="shrink-0 !text-white"
                style={{
                  color: '#ffffff',
                  fill: 'none'
                }}
              />

              <span
                className="relative z-10 inline-block whitespace-nowrap !text-white"
                style={{
                  color: '#ffffff',
                  WebkitTextFillColor: '#ffffff',
                  visibility: 'visible',
                  opacity: 1
                }}
              >
                {submittingAgreement ? t.submitting : t.submitAgreement}
              </span>
            </button>
          </form>
        </section>

        {/* Announcements */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Megaphone size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#142B59]">{t.announcements}</h2>
              <p className="text-sm text-slate-500">{t.announcementsDescription}</p>
            </div>
          </div>

          {announcements.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {announcements.map(item => (
                <article
                  key={item.id}
                  className="rounded-xl border border-blue-100 bg-slate-50 p-5"
                >
                  <div className="mb-3 flex items-center gap-2 text-orange-600">
                    <Newspaper size={18} />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      {item.published_at
                        ? new Date(item.published_at).toLocaleDateString()
                        : ''}
                    </span>
                  </div>
                  <h3 className="font-black text-[#142B59]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {String(item.content || '').slice(0, 180)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedAnnouncement(item)}
                    className="mt-4 text-sm font-bold text-blue-700 hover:text-orange-600"
                  >
                    {t.readAnnouncement}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              {t.noAnnouncements}
            </p>
          )}
        </section>

        {/* Announcement details */}
        {selectedAnnouncement && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
            onClick={() => setSelectedAnnouncement(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl md:p-8"
              onClick={e => e.stopPropagation()}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <h2 className="text-2xl font-black text-[#142B59]">
                  {selectedAnnouncement.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedAnnouncement(null)}
                  className="rounded-lg px-3 py-2 font-bold text-slate-500 hover:bg-slate-100"
                >
                  ×
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {selectedAnnouncement.content}
              </p>
              {selectedAnnouncement.published_at && (
                <p className="mt-6 text-xs text-slate-400">
                  {new Date(selectedAnnouncement.published_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Contact */}
        <section className="relative overflow-hidden rounded-2xl bg-[#142B59] p-7 text-white shadow-xl md:p-10">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

          <div className="relative">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-400">
                  {t.schoolInfo}
                </p>
                <h2 className="mt-3 text-3xl font-black">{t.contact}</h2>
                <p className="mt-3 max-w-xl leading-7 text-blue-100">
                  {t.contactDescription}
                </p>
              </div>

              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-orange-400">
                <School size={34} />
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {schoolContacts.map(contact => (
                <ContactCard key={contact.key} contact={contact} t={t} />
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="border-t border-blue-100 bg-white">
        <div className="container-page flex flex-col justify-between gap-3 py-6 text-sm text-slate-500 md:flex-row">
          <p className="font-semibold text-[#142B59]">SIMS - {t.footer}</p>
          <p>© {new Date().getFullYear()} SIMS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
