import React, { useState, useMemo, useRef, useEffect } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Building2,
  Calendar,
  Check,
  X,
  Plus,
  Trash2,
  Edit3,
  Printer,
  FileText,
  LayoutDashboard,
  AlertTriangle,
  Scale,
  Mail,
  Users,
  ShieldCheck,
  Sparkles,
  Upload,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  BarChart3,
  Layers,
  Lock,
  LogOut,
  UserPlus,
  UserCheck,
  UserX,
  KeyRound,
  Search,
  Shield,
  Eye,
  History,
  Cloud,
  CloudOff,
  Loader2
} from 'lucide-react';

// Configuración de Firebase proporcionada
const firebaseConfig = {
  apiKey: "AIzaSyDsLh1y1ZeL_V14xLcV1qihcoJWJ68B7yQ",
  authDomain: "informe-mensual-e9c87.firebaseapp.com",
  projectId: "informe-mensual-e9c87",
  storageBucket: "informe-mensual-e9c87.firebasestorage.app",
  messagingSenderId: "519409951016",
  appId: "1:519409951016:web:71441034064ad81e86301d",
  measurementId: "G-QB9K5J5KQ6"
};

const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'informe-mensual-e9c87';

// Roles predefinidos y permisos granulares por defecto
const ROLE_PRESETS = {
  super_admin: {
    label: 'Super Administrador / Director',
    shortLabel: 'Super Admin',
    badgeClass: 'bg-[#236B88] text-white border-[#236B88]',
    defaultPermissions: {
      manageUsers: true,
      editMonthlyData: true,
      editMaintenance: true,
      exportReports: true
    }
  },
  community_admin: {
    label: 'Administrador de Comunidad',
    shortLabel: 'Admin. Comunidad',
    badgeClass: 'bg-[#539EB0]/15 text-[#236B88] border-[#539EB0]/40',
    defaultPermissions: {
      manageUsers: false,
      editMonthlyData: true,
      editMaintenance: true,
      exportReports: true
    }
  },
  committee_viewer: {
    label: 'Comité de Administración / Consulta',
    shortLabel: 'Comité (Lectura)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultPermissions: {
      manageUsers: false,
      editMonthlyData: false,
      editMaintenance: false,
      exportReports: true
    }
  }
};

// Usuarios precargados en el portal de acceso
const INITIAL_USERS = [
  {
    id: 'usr-1',
    name: 'Carlos Andreü',
    email: 'director@andreuadmin.cl',
    password: '123',
    position: 'Director General',
    role: 'super_admin',
    status: 'active',
    allCommunities: true,
    assignedCommunities: ['com-1', 'com-2', 'com-3'],
    permissions: {
      manageUsers: true,
      editMonthlyData: true,
      editMaintenance: true,
      exportReports: true
    },
    lastAccess: 'Hoy, 15:40 hrs'
  },
  {
    id: 'usr-2',
    name: 'Valentina Soto',
    email: 'vsoto@andreuadmin.cl',
    password: '123',
    position: 'Administradora Titular',
    role: 'community_admin',
    status: 'active',
    allCommunities: false,
    assignedCommunities: ['com-1', 'com-2'],
    permissions: {
      manageUsers: false,
      editMonthlyData: true,
      editMaintenance: true,
      exportReports: true
    },
    lastAccess: 'Hoy, 11:20 hrs'
  },
  {
    id: 'usr-3',
    name: 'Roberto Méndez',
    email: 'comite.parquealmagro@gmail.com',
    password: '123',
    position: 'Presidente Comité de Administración',
    role: 'committee_viewer',
    status: 'active',
    allCommunities: false,
    assignedCommunities: ['com-1'],
    permissions: {
      manageUsers: false,
      editMonthlyData: false,
      editMaintenance: false,
      exportReports: true
    },
    lastAccess: 'Ayer, 19:05 hrs'
  },
  {
    id: 'usr-4',
    name: 'Camila Fuentes',
    email: 'cfuentes@andreuadmin.cl',
    password: '123',
    position: 'Asistente de Operaciones',
    role: 'community_admin',
    status: 'suspended',
    allCommunities: false,
    assignedCommunities: ['com-3'],
    permissions: {
      manageUsers: false,
      editMonthlyData: true,
      editMaintenance: false,
      exportReports: true
    },
    lastAccess: '10 Dic 2026'
  }
];

const INITIAL_AUDIT_LOGS = [
  {
    id: 'log-1',
    timestamp: '14 Dic 2026, 15:30',
    actor: 'Carlos Andreü',
    action: 'Asignación de permisos',
    detail: 'Otorgó acceso a Condominio Parque Almagro y Edificio Mirador del Bosque a Valentina Soto.'
  },
  {
    id: 'log-2',
    timestamp: '12 Dic 2026, 10:15',
    actor: 'Carlos Andreü',
    action: 'Creación de usuario',
    detail: 'Creó cuenta de Comité (Solo Lectura) para Roberto Méndez en Condominio Parque Almagro.'
  }
];

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const FULL_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
];

// Cápsulas normativas predefinidas según la Ley 21.442 de Copropiedad Inmobiliaria
const LEY_21442_TEMPLATES = [
  {
    id: 'ley-gc',
    category: 'Gastos Comunes (Art. 6° y 7°)',
    title: 'Obligación oportuna de pago de gastos comunes',
    text: 'Conforme a los Arts. 6° y 7° de la Ley 21.442, todo copropietario está obligado a contribuir oportunamente tanto a los gastos comunes ordinarios como extraordinarios. El retardo devenga el interés máximo convencional y faculta el corte de suministro eléctrico tras 3 o más cuotas impagas.'
  },
  {
    id: 'ley-convivencia',
    category: 'Convivencia y Ruidos (Art. 27°)',
    title: 'Respeto de horarios de descanso y ruidos molestos',
    text: 'De acuerdo con el Art. 27° de la Ley 21.442 y el Reglamento de Copropiedad, queda prohibido perturbar la tranquilidad de los copropietarios con ruidos molestos, música a alto volumen o trabajos fuera de horario permitido, siendo causal de multa cursada por el Comité.'
  },
  {
    id: 'ley-espacios',
    category: 'Bienes Comunes (Art. 28°)',
    title: 'Uso adecuado y reserva de espacios comunes',
    text: 'Según el Art. 28° de la Ley 21.442, cada copropietario podrá servirse de los bienes de dominio común empleándolos según su destino ordinario, sin perjuicio del uso legítimo de los demás y respetando los protocolos vigentes de reserva y aforo.'
  },
  {
    id: 'ley-mascotas',
    category: 'Tenencia Responsable (Art. 8° b)',
    title: 'Tenencia responsable de mascotas en áreas comunes',
    text: 'La Ley 21.442 prohíbe impedir la tenencia de mascotas en las unidades, pero exige que su tránsito por espacios comunes se realice siempre con sujeción (correa/arnés), evitando ruidos persistentes o daños sanitarios.'
  },
  {
    id: 'ley-arriendos',
    category: 'Arriendos Temporales (Art. 8° y 32°)',
    title: 'Registro de residentes y uso habitacional',
    text: 'En cumplimiento de la Ley 21.442, los propietarios que arrienden sus unidades deben informar los datos de los ocupantes a la Administración y respetar las restricciones del Reglamento respecto a hospedaje temporal.'
  },
  {
    id: 'ley-emergencias',
    category: 'Seguridad y Mantenciones (Art. 36°)',
    title: 'Planes de emergencia y mantención de instalaciones críticas',
    text: 'Conforme al Art. 36° de la Ley 21.442, la Administración ejecuta el plan anual de mantención preventiva de ascensores, redes húmedas/secas y grupos electrógenos, siendo deber de la comunidad mantener despejadas las vías de evacuación.'
  }
];

// Comunidades residenciales precargadas para demostración
const INITIAL_COMMUNITIES = [
  {
    id: 'com-1',
    name: 'Condominio Parque Almagro',
    address: 'Av. Santa Isabel 1140, Santiago',
    units: 148,
    email: 'parquealmagro@andreuadmin.cl',
    maintenanceSchedule: [
      { id: 'm1', name: 'Ascensores', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm2', name: 'Sistema de impulsión agua potable', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm3', name: 'Piscina', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm4', name: 'Jardines', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm5', name: 'Control de plagas', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm6', name: 'Grupo electrógeno', months: ['', '', 'prog', '', '', 'prog', '', '', 'prog', '', '', 'prog'] },
      { id: 'm7', name: 'Inyección y extracción', months: ['', 'prog', '', '', 'prog', '', '', 'prog', '', '', 'prog', ''] },
      { id: 'm8', name: 'Corrientes débiles', months: ['ok', '', 'prog', '', 'prog', '', 'prog', '', 'prog', '', 'prog', ''] },
      { id: 'm9', name: 'Gimnasio', months: ['ok', '', 'prog', '', 'prog', '', 'prog', '', 'prog', '', 'prog', ''] }
    ],
    records: {
      '2026-0': {
        news: [
          {
            id: 'n1',
            title: 'Certificación anual de ascensores aprobada',
            category: 'Seguridad',
            detail: 'Se completó la inspección técnica de los 3 elevadores sin observaciones críticas.'
          },
          {
            id: 'n2',
            title: 'Modernización de iluminación LED en subterráneos',
            category: 'Mejora',
            detail: 'Recambio de 42 luminarias con sensores de movimiento para ahorro energético.'
          },
          {
            id: 'n3',
            title: 'Protocolo estival de uso de piscina y quincho',
            category: 'Comunidad',
            detail: 'Se recuerda registrar invitados en conserjería con 24 horas de anticipación.'
          }
        ],
        selectedLaws: ['ley-gc', 'ley-convivencia', 'ley-espacios'],
        customLawNote: 'Se recuerda que las mudanzas deben coordinarse con Administración de lunes a sábado entre 09:00 y 18:00 hrs.',
        fines: [
          { id: 'f1', reason: 'Ruidos molestos fuera de horario', count: 6 },
          { id: 'f2', reason: 'Uso indebido de estacionamientos de visita', count: 5 },
          { id: 'f3', reason: 'Mascotas sin sujeción en áreas comunes', count: 3 },
          { id: 'f4', reason: 'Basura fuera de ductos / horarios', count: 2 }
        ],
        morosidadPercent: 8.4,
        previousMorosidadPercent: 9.8,
        morosidadNotes: 'Disminución de 1,4% respecto al mes anterior tras acuerdos de pago con 4 unidades.',
        commonAreas: [
          { id: 'ca1', name: 'Quinchos Panorámicos', uses: 44 },
          { id: 'ca2', name: 'Gimnasio', uses: 112 },
          { id: 'ca3', name: 'Piscina', uses: 96 },
          { id: 'ca4', name: 'Sala Multiuso / Eventos', uses: 18 },
          { id: 'ca5', name: 'Lavandería', uses: 68 }
        ]
      }
    }
  },
  {
    id: 'com-2',
    name: 'Edificio Mirador del Bosque',
    address: 'Av. Providencia 2450, Providencia',
    units: 92,
    email: 'miradordelbosque@andreuadmin.cl',
    maintenanceSchedule: [
      { id: 'm1', name: 'Ascensores', months: ['ok', 'ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm2', name: 'Sala de calderas y agua caliente', months: ['ok', 'no', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm3', name: 'Portones vehiculares automáticos', months: ['ok', 'ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm4', name: 'Jardines y riego automático', months: ['ok', 'ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm5', name: 'Control de plagas', months: ['ok', '', 'prog', '', 'prog', '', 'prog', '', 'prog', '', 'prog', ''] },
      { id: 'm6', name: 'Grupo electrógeno', months: ['ok', '', '', 'prog', '', '', 'prog', '', '', 'prog', '', ''] }
    ],
    records: {
      '2026-0': {
        news: [
          {
            id: 'n21',
            title: 'Mantención preventiva de portón acceso norte',
            category: 'Mantención',
            detail: 'Cambio de cremallera y calibración de fotoceldas de seguridad.'
          }
        ],
        selectedLaws: ['ley-gc', 'ley-arriendos'],
        customLawNote: '',
        fines: [
          { id: 'f21', reason: 'Estacionamiento de visitas excedido', count: 4 },
          { id: 'f22', reason: 'Ruidos molestos', count: 3 }
        ],
        morosidadPercent: 6.2,
        previousMorosidadPercent: 6.5,
        morosidadNotes: 'Cartera saludable con bajo índice de atraso mayor a 60 días.',
        commonAreas: [
          { id: 'ca21', name: 'Gimnasio', uses: 85 },
          { id: 'ca22', name: 'Cowork / Sala Reuniones', uses: 52 },
          { id: 'ca23', name: 'Quincho Azotea', uses: 29 }
        ]
      }
    }
  },
  {
    id: 'com-3',
    name: 'Condominio Altos de Ñuñoa',
    address: 'Irarrázaval 3890, Ñuñoa',
    units: 180,
    email: 'altosnunoa@andreuadmin.cl',
    maintenanceSchedule: [
      { id: 'm1', name: 'Ascensores', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm2', name: 'Sistema de impulsión agua potable', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm3', name: 'Piscina', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm4', name: 'Jardines', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm5', name: 'Control de plagas', months: ['ok', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog', 'prog'] },
      { id: 'm6', name: 'Corrientes débiles y CCTV', months: ['ok', '', 'prog', '', 'prog', '', 'prog', '', 'prog', '', 'prog', ''] }
    ],
    records: {}
  }
];

// Helper para obtener o inicializar el registro mensual de una comunidad
const getMonthRecord = (community, year, monthIdx) => {
  const key = `${year}-${monthIdx}`;
  if (community?.records && community.records[key]) {
    return community.records[key];
  }
  return {
    news: [],
    selectedLaws: ['ley-gc', 'ley-convivencia'],
    customLawNote: '',
    fines: [
      { id: 'def-f1', reason: 'Ruidos molestos fuera de horario', count: 2 },
      { id: 'def-f2', reason: 'Uso indebido de estacionamientos', count: 1 }
    ],
    morosidadPercent: 7.5,
    previousMorosidadPercent: 8.0,
    morosidadNotes: 'Gestión activa de cobranza preventiva vía correo y conserjería.',
    commonAreas: [
      { id: 'def-ca1', name: 'Quinchos', uses: 24 },
      { id: 'def-ca2', name: 'Gimnasio', uses: 65 },
      { id: 'def-ca3', name: 'Sala Multiuso', uses: 14 }
    ]
  };
};

// Componente del Logotipo Corporativo ANDREÜ (Vectorial fiel a andreu-09.png + opción de carga personalizada)
const AndreuLogo = ({ customLogoUrl, className = 'h-14' }) => {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt="Logo Administración"
        className={`${className} w-auto object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 680 245"
      className={`${className} w-auto select-none`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ANDREÜ Asesoría y administración."
    >
      {/* Silueta izquierda edificio en perspectiva */}
      <polygon points="14,75 29,63 29,83 14,95" fill="#DCD9D6" />
      <polygon points="35,58 48,48 48,68 35,78" fill="#DCD9D6" />
      <polygon points="14,108 29,96 29,122 14,132" fill="#DCD9D6" />
      <polygon points="35,92 48,82 48,110 35,120" fill="#DCD9D6" />
      <polygon points="16,144 26,138 26,156 16,158" fill="#DCD9D6" />
      <polygon points="35,134 49,125 49,155 35,157" fill="#DCD9D6" />

      {/* Bloque principal edificio gris claro con letra A calada */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M64 2L184 52V184H64V2ZM124 78L92 168H110L117 148H147L154 168H173L140 78H124ZM122 133L132 103L142 133H122Z"
        fill="#DCD9D6"
      />

      {/* Texto ANDREÜ en azul petróleo corporativo */}
      <text
        x="192"
        y="168"
        fill="#539EB0"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="118"
        letterSpacing="3"
      >
        NDREU
      </text>

      {/* Diéresis gris sobre la U */}
      <circle cx="598" cy="88" r="10.5" fill="#7D7D7D" />
      <circle cx="655" cy="88" r="10.5" fill="#7D7D7D" />

      {/* Bajada "Asesoria y administración." */}
      <text
        x="4"
        y="226"
        fill="#7D7D7D"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontWeight="400"
        fontSize="44"
        letterSpacing="0.5"
      >
        Asesoria y administración.
      </text>
    </svg>
  );
};

// Error Boundary para capturar errores de renderizado en tiempo de ejecución
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar la aplicación.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 p-6 shadow-lg text-center">
            <h2 className="text-lg font-extrabold text-red-600">Se produjo un error de visualización</h2>
            <p className="text-xs text-slate-600 mt-2">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="mt-4 px-4 py-2 bg-[#236B88] text-white text-xs font-bold rounded-xl"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AndreuDashboardContent() {
  const [communities, setCommunities] = useState(INITIAL_COMMUNITIES);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);

  // Estado de conexión a Firebase Auth & Firestore
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('connecting'); // 'connecting' | 'connected' | 'error'
  const [cloudErrorMsg, setCloudErrorMsg] = useState('');
  const seededCollectionsRef = useRef({ users: false, communities: false, logs: false });

  // Estado de autenticación del Portal de Acceso
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loginEmail, setLoginEmail] = useState('director@andreuadmin.cl');
  const [loginPassword, setLoginPassword] = useState('123');
  const [loginError, setLoginError] = useState('');

  const [selectedCommunityId, setSelectedCommunityId] = useState(INITIAL_COMMUNITIES[0].id);
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(0);
  const [activeMode, setActiveMode] = useState('editor'); // 'users' | 'editor' | 'report'
  const [customLogoUrl, setCustomLogoUrl] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Estados del módulo de Gestión de Usuarios
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    position: '',
    role: 'community_admin',
    status: 'active',
    allCommunities: false,
    assignedCommunities: [],
    permissions: { ...ROLE_PRESETS.community_admin.defaultPermissions }
  });

  // Modal de gestión de comunidades
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [editingCommunity, setEditingCommunity] = useState(null);
  const [communityForm, setCommunityForm] = useState({
    name: '',
    address: '',
    units: 100,
    email: ''
  });

  // Formularios locales de ingreso
  const [newMaintItem, setNewMaintItem] = useState('');
  const [newNewsTitle, setNewNewsTitle] = useState('');
  const [newNewsCategory, setNewNewsCategory] = useState('Comunidad');
  const [newNewsDetail, setNewNewsDetail] = useState('');

  const [newFineReason, setNewFineReason] = useState('');
  const [newFineCount, setNewFineCount] = useState(1);

  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaUses, setNewAreaUses] = useState(10);

  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // 1. Inicializar autenticación de Firebase PRIMERO (Regla 3)
  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        if (isMounted) {
          setCloudStatus('error');
          setCloudErrorMsg(err?.message || 'No se pudo autenticar con Firebase.');
        }
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (isMounted) {
        setFirebaseUser(fbUser);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Helpers de persistencia en Firestore (Rutas estrictas /artifacts/{appId}/public/data/...)
  const saveUserToCloud = async (userObj) => {
    if (!firebaseUser) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'andreu_users', userObj.id),
        userObj
      );
    } catch (err) {
      console.error('Error guardando usuario en Firestore:', err);
    }
  };

  const deleteUserFromCloud = async (userId) => {
    if (!firebaseUser) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'andreu_users', userId));
    } catch (err) {
      console.error('Error eliminando usuario en Firestore:', err);
    }
  };

  const saveCommunityToCloud = async (commObj) => {
    if (!firebaseUser) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'andreu_communities', commObj.id),
        commObj
      );
    } catch (err) {
      console.error('Error guardando comunidad en Firestore:', err);
    }
  };

  const saveAuditLogToCloud = async (logObj) => {
    if (!firebaseUser) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'andreu_audit_logs', logObj.id),
        logObj
      );
    } catch (err) {
      console.error('Error guardando bitácora en Firestore:', err);
    }
  };

  // 2. Suscripción en tiempo real a Firestore (Usuarios, Comunidades y Bitácora)
  useEffect(() => {
    if (!firebaseUser) return;

    const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'andreu_users');
    const commsCol = collection(db, 'artifacts', appId, 'public', 'data', 'andreu_communities');
    const logsCol = collection(db, 'artifacts', appId, 'public', 'data', 'andreu_audit_logs');

    const unsubUsers = onSnapshot(
      usersCol,
      (snapshot) => {
        setCloudStatus('connected');
        setCloudErrorMsg('');
        if (snapshot.empty && !seededCollectionsRef.current.users) {
          seededCollectionsRef.current.users = true;
          INITIAL_USERS.forEach((u) => {
            setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'andreu_users', u.id),
              u
            ).catch(console.error);
          });
        } else if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setUsers(list);
        }
      },
      (error) => {
        setCloudStatus('error');
        setCloudErrorMsg(error?.message || 'Error de permisos en Firestore.');
      }
    );

    const unsubComms = onSnapshot(
      commsCol,
      (snapshot) => {
        setCloudStatus('connected');
        if (snapshot.empty && !seededCollectionsRef.current.communities) {
          seededCollectionsRef.current.communities = true;
          INITIAL_COMMUNITIES.forEach((c) => {
            setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'andreu_communities', c.id),
              c
            ).catch(console.error);
          });
        } else if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setCommunities(list);
        }
      },
      (error) => {
        setCloudStatus('error');
        setCloudErrorMsg(error?.message || 'Error cargando comunidades.');
      }
    );

    const unsubLogs = onSnapshot(
      logsCol,
      (snapshot) => {
        if (snapshot.empty && !seededCollectionsRef.current.logs) {
          seededCollectionsRef.current.logs = true;
          INITIAL_AUDIT_LOGS.forEach((l) => {
            setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'andreu_audit_logs', l.id),
              l
            ).catch(console.error);
          });
        } else if (!snapshot.empty) {
          const list = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          setAuditLogs(list);
        }
      },
      (error) => {
        console.error('Error cargando bitácora:', error);
      }
    );

    return () => {
      unsubUsers();
      unsubComms();
      unsubLogs();
    };
  }, [firebaseUser]);

  // Usuario autenticado actual
  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  // Comunidades visibles según los permisos del usuario autenticado
  const accessibleCommunities = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'super_admin' || currentUser.allCommunities) {
      return communities;
    }
    return communities.filter((c) => currentUser.assignedCommunities.includes(c.id));
  }, [communities, currentUser]);

  // Asegurar que la comunidad seleccionada esté dentro de las permitidas para el usuario
  const effectiveSelectedCommunityId = useMemo(() => {
    if (accessibleCommunities.some((c) => c.id === selectedCommunityId)) {
      return selectedCommunityId;
    }
    return accessibleCommunities[0]?.id || communities[0]?.id;
  }, [accessibleCommunities, selectedCommunityId, communities]);

  const currentCommunity = useMemo(
    () =>
      accessibleCommunities.find((c) => c.id === effectiveSelectedCommunityId) ||
      accessibleCommunities[0] ||
      communities[0],
    [accessibleCommunities, effectiveSelectedCommunityId, communities]
  );

  const currentRecord = useMemo(
    () => getMonthRecord(currentCommunity, selectedYear, selectedMonth),
    [currentCommunity, selectedYear, selectedMonth]
  );

  // Permisos efectivos del usuario en sesión
  const canManageUsers = Boolean(currentUser?.permissions?.manageUsers);
  const canEditMonthlyData = Boolean(currentUser?.permissions?.editMonthlyData);
  const canEditMaintenance = Boolean(currentUser?.permissions?.editMaintenance);
  const canExportReports = Boolean(currentUser?.permissions?.exportReports);
  const isReadOnlyUser = !canEditMonthlyData && !canEditMaintenance;

  // Registrar entrada en Bitácora de Auditoría
  const addAuditLog = (action, detail) => {
    const now = new Date();
    const formatted = `${now.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })}, ${now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;

    const newLog = {
      id: `log-${Date.now()}`,
      createdAt: Date.now(),
      timestamp: formatted,
      actor: currentUser?.name || 'Sistema',
      action,
      detail
    };

    setAuditLogs((prev) => [newLog, ...prev]);
    saveAuditLogToCloud(newLog);
  };

  // --- AUTENTICACIÓN / PORTAL DE ACCESO ---
  const authenticateUser = (userObj) => {
    if (userObj.status === 'suspended') {
      setLoginError('Esta cuenta se encuentra suspendida. Contacta al Super Administrador.');
      return;
    }
    setLoginError('');
    setCurrentUserId(userObj.id);

    const allowedComms =
      userObj.role === 'super_admin' || userObj.allCommunities
        ? communities
        : communities.filter((c) => userObj.assignedCommunities.includes(c.id));

    if (allowedComms.length > 0) {
      setSelectedCommunityId(allowedComms[0].id);
    }

    if (!userObj.permissions.editMonthlyData && !userObj.permissions.editMaintenance) {
      setActiveMode('report');
    } else {
      setActiveMode('editor');
    }

    const updatedUser = { ...userObj, lastAccess: 'Ahora mismo' };
    setUsers((prev) => prev.map((u) => (u.id === userObj.id ? updatedUser : u)));
    saveUserToCloud(updatedUser);
    showToast(`Bienvenido/a, ${userObj.name}`);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const found = users.find(
      (u) => u.email.trim().toLowerCase() === loginEmail.trim().toLowerCase()
    );
    if (!found) {
      setLoginError('No existe un usuario registrado con ese correo electrónico.');
      return;
    }
    if (found.password !== loginPassword) {
      setLoginError('Contraseña incorrecta. Verifica tus credenciales.');
      return;
    }
    authenticateUser(found);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setLoginError('');
  };

  // --- GESTIÓN DE USUARIOS (ASIGNAR, MODIFICAR, ELIMINAR) ---
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      const matchesStatus = userStatusFilter === 'all' || u.status === userStatusFilter;
      const q = userSearch.trim().toLowerCase();
      if (!q) return matchesRole && matchesStatus;

      const commNames = u.allCommunities
        ? 'todas las comunidades'
        : communities
            .filter((c) => u.assignedCommunities.includes(c.id))
            .map((c) => c.name.toLowerCase())
            .join(' ');

      const matchesQuery =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.position.toLowerCase().includes(q) ||
        commNames.includes(q);

      return matchesRole && matchesStatus && matchesQuery;
    });
  }, [users, userRoleFilter, userStatusFilter, userSearch, communities]);

  const userStats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const admins = users.filter(
      (u) => u.role === 'super_admin' || u.role === 'community_admin'
    ).length;
    const committee = users.filter((u) => u.role === 'committee_viewer').length;
    return { total, active, admins, committee };
  }, [users]);

  const openCreateUserModal = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      password: '123',
      position: 'Administrador de Comunidad',
      role: 'community_admin',
      status: 'active',
      allCommunities: false,
      assignedCommunities: communities[0] ? [communities[0].id] : [],
      permissions: { ...ROLE_PRESETS.community_admin.defaultPermissions }
    });
    setShowUserModal(true);
  };

  const openEditUserModal = (user) => {
    setEditingUser(user);
    setUserForm({
      name: user.name,
      email: user.email,
      password: user.password,
      position: user.position,
      role: user.role,
      status: user.status,
      allCommunities: Boolean(user.allCommunities),
      assignedCommunities: [...user.assignedCommunities],
      permissions: { ...user.permissions }
    });
    setShowUserModal(true);
  };

  const handleUserRoleChange = (newRole) => {
    const preset = ROLE_PRESETS[newRole];
    setUserForm((prev) => ({
      ...prev,
      role: newRole,
      allCommunities: newRole === 'super_admin' ? true : prev.allCommunities,
      permissions: { ...preset.defaultPermissions }
    }));
  };

  const toggleFormCommunity = (commId) => {
    setUserForm((prev) => {
      const exists = prev.assignedCommunities.includes(commId);
      const next = exists
        ? prev.assignedCommunities.filter((id) => id !== commId)
        : [...prev.assignedCommunities, commId];
      return { ...prev, assignedCommunities: next };
    });
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.email.trim()) return;

    const cleanEmail = userForm.email.trim().toLowerCase();
    const emailTaken = users.some(
      (u) => u.email.toLowerCase() === cleanEmail && u.id !== editingUser?.id
    );
    if (emailTaken) {
      showToast('Error: Ya existe otro usuario con ese correo electrónico.');
      return;
    }

    const assignedList =
      userForm.allCommunities || userForm.role === 'super_admin'
        ? communities.map((c) => c.id)
        : userForm.assignedCommunities;

    if (editingUser) {
      if (
        editingUser.role === 'super_admin' &&
        (userForm.role !== 'super_admin' || userForm.status !== 'active')
      ) {
        const otherActiveSuperAdmins = users.filter(
          (u) => u.id !== editingUser.id && u.role === 'super_admin' && u.status === 'active'
        );
        if (otherActiveSuperAdmins.length === 0) {
          showToast('Debe existir al menos un Super Administrador activo en el sistema.');
          return;
        }
      }

      const updatedUserObj = {
        ...editingUser,
        name: userForm.name.trim(),
        email: cleanEmail,
        password: userForm.password || editingUser.password,
        position: userForm.position.trim() || ROLE_PRESETS[userForm.role].shortLabel,
        role: userForm.role,
        status: userForm.status,
        allCommunities: userForm.allCommunities || userForm.role === 'super_admin',
        assignedCommunities: assignedList,
        permissions: { ...userForm.permissions }
      };

      setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? updatedUserObj : u)));
      saveUserToCloud(updatedUserObj);
      addAuditLog(
        'Modificación de usuario',
        `Actualizó perfil, permisos y comunidades de ${updatedUserObj.name} (${ROLE_PRESETS[userForm.role].shortLabel}).`
      );
      showToast(`Usuario "${updatedUserObj.name}" actualizado y sincronizado.`);
    } else {
      const newUser = {
        id: `usr-${Date.now()}`,
        name: userForm.name.trim(),
        email: cleanEmail,
        password: userForm.password || '123',
        position: userForm.position.trim() || ROLE_PRESETS[userForm.role].shortLabel,
        role: userForm.role,
        status: userForm.status,
        allCommunities: userForm.allCommunities || userForm.role === 'super_admin',
        assignedCommunities: assignedList,
        permissions: { ...userForm.permissions },
        lastAccess: 'Pendiente primer ingreso'
      };
      setUsers((prev) => [...prev, newUser]);
      saveUserToCloud(newUser);
      addAuditLog(
        'Asignación de nuevo usuario',
        `Creó cuenta para ${newUser.name} (${newUser.email}) con rol ${ROLE_PRESETS[newUser.role].shortLabel}.`
      );
      showToast(`Usuario "${newUser.name}" creado y guardado en Firebase.`);
    }

    setShowUserModal(false);
  };

  const handleToggleUserStatus = (targetUser) => {
    if (targetUser.id === currentUser?.id) {
      showToast('No puedes suspender tu propia sesión activa.');
      return;
    }
    const nextStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    if (targetUser.role === 'super_admin' && nextStatus === 'suspended') {
      const otherSuper = users.filter(
        (u) => u.id !== targetUser.id && u.role === 'super_admin' && u.status === 'active'
      );
      if (otherSuper.length === 0) {
        showToast('No se puede suspender al único Super Administrador activo.');
        return;
      }
    }

    const updatedTarget = { ...targetUser, status: nextStatus };
    setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updatedTarget : u)));
    saveUserToCloud(updatedTarget);
    addAuditLog(
      nextStatus === 'active' ? 'Activación de usuario' : 'Suspensión de usuario',
      `Cambió estado de ${targetUser.name} a ${nextStatus === 'active' ? 'Activo' : 'Suspendido'}.`
    );
    showToast(
      `Acceso de ${targetUser.name} ${nextStatus === 'active' ? 'activado' : 'suspendido'}.`
    );
  };

  const confirmDeleteUser = () => {
    if (!userToDelete) return;
    if (userToDelete.id === currentUser?.id) {
      showToast('No puedes eliminar el usuario con el que tienes sesión iniciada.');
      setUserToDelete(null);
      return;
    }
    if (userToDelete.role === 'super_admin') {
      const otherSuper = users.filter(
        (u) => u.id !== userToDelete.id && u.role === 'super_admin' && u.status === 'active'
      );
      if (otherSuper.length === 0) {
        showToast('Debe permanecer al menos un Super Administrador activo.');
        setUserToDelete(null);
        return;
      }
    }

    setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
    deleteUserFromCloud(userToDelete.id);
    addAuditLog(
      'Eliminación de usuario',
      `Eliminó definitivamente la cuenta de ${userToDelete.name} (${userToDelete.email}).`
    );
    showToast(`Usuario "${userToDelete.name}" eliminado de Firebase.`);
    setUserToDelete(null);
  };

  // Actualizar datos del mes activo de forma inmutable y persistir en Firestore
  const updateCurrentMonthRecord = (updater) => {
    const key = `${selectedYear}-${selectedMonth}`;
    setCommunities((prev) =>
      prev.map((comm) => {
        if (comm.id !== currentCommunity.id) return comm;
        const prevRec = getMonthRecord(comm, selectedYear, selectedMonth);
        const nextRec = typeof updater === 'function' ? updater(prevRec) : { ...prevRec, ...updater };
        const updatedComm = {
          ...comm,
          records: {
            ...comm.records,
            [key]: nextRec
          }
        };
        saveCommunityToCloud(updatedComm);
        return updatedComm;
      })
    );
  };

  // --- HANDLERS DE MANTENCIONES ANUALES ---
  const cycleMaintenanceCell = (rowId, monthIdx) => {
    const order = ['ok', 'no', 'prog', ''];
    setCommunities((prev) =>
      prev.map((comm) => {
        if (comm.id !== currentCommunity.id) return comm;
        const updatedComm = {
          ...comm,
          maintenanceSchedule: comm.maintenanceSchedule.map((row) => {
            if (row.id !== rowId) return row;
            const currentVal = row.months[monthIdx] || '';
            const nextVal = order[(order.indexOf(currentVal) + 1) % order.length];
            const updatedMonths = [...row.months];
            updatedMonths[monthIdx] = nextVal;
            return { ...row, months: updatedMonths };
          })
        };
        saveCommunityToCloud(updatedComm);
        return updatedComm;
      })
    );
  };

  const handleAddMaintenanceRow = (e) => {
    e.preventDefault();
    if (!newMaintItem.trim()) return;
    setCommunities((prev) =>
      prev.map((comm) => {
        if (comm.id !== currentCommunity.id) return comm;
        const updatedComm = {
          ...comm,
          maintenanceSchedule: [
            ...comm.maintenanceSchedule,
            {
              id: `m-${Date.now()}`,
              name: newMaintItem.trim(),
              months: Array(12).fill('prog')
            }
          ]
        };
        saveCommunityToCloud(updatedComm);
        return updatedComm;
      })
    );
    setNewMaintItem('');
    showToast('Ítem agregado al cronograma anual y guardado en Firebase.');
  };

  const handleRemoveMaintenanceRow = (rowId) => {
    setCommunities((prev) =>
      prev.map((comm) => {
        if (comm.id !== currentCommunity.id) return comm;
        const updatedComm = {
          ...comm,
          maintenanceSchedule: comm.maintenanceSchedule.filter((r) => r.id !== rowId)
        };
        saveCommunityToCloud(updatedComm);
        return updatedComm;
      })
    );
  };

  // --- HANDLERS DE NOVEDADES DEL MES ---
  const handleAddNews = (e) => {
    e.preventDefault();
    if (!newNewsTitle.trim()) return;
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      news: [
        ...rec.news,
        {
          id: `news-${Date.now()}`,
          title: newNewsTitle.trim(),
          category: newNewsCategory,
          detail: newNewsDetail.trim()
        }
      ]
    }));
    setNewNewsTitle('');
    setNewNewsDetail('');
    showToast('Novedad incorporada al informe mensual.');
  };

  const handleDeleteNews = (newsId) => {
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      news: rec.news.filter((n) => n.id !== newsId)
    }));
  };

  // --- HANDLERS DE NORMATIVA LEY 21.442 ---
  const toggleLawTemplate = (lawId) => {
    updateCurrentMonthRecord((rec) => {
      const exists = rec.selectedLaws.includes(lawId);
      return {
        ...rec,
        selectedLaws: exists
          ? rec.selectedLaws.filter((id) => id !== lawId)
          : [...rec.selectedLaws, lawId]
      };
    });
  };

  // --- HANDLERS DE MULTAS DEL MES (ANÓNIMAS) ---
  const handleAddFine = (e) => {
    e.preventDefault();
    if (!newFineReason.trim() || Number(newFineCount) <= 0) return;
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      fines: [
        ...rec.fines,
        {
          id: `fine-${Date.now()}`,
          reason: newFineReason.trim(),
          count: Number(newFineCount)
        }
      ]
    }));
    setNewFineReason('');
    setNewFineCount(1);
    showToast('Causal de multa registrada (sin datos personales).');
  };

  const handleUpdateFineCount = (fineId, delta) => {
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      fines: rec.fines.map((f) =>
        f.id === fineId ? { ...f, count: Math.max(0, f.count + delta) } : f
      )
    }));
  };

  const handleDeleteFine = (fineId) => {
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      fines: rec.fines.filter((f) => f.id !== fineId)
    }));
  };

  // --- HANDLERS DE ESPACIOS COMUNES ---
  const handleAddCommonArea = (e) => {
    e.preventDefault();
    if (!newAreaName.trim()) return;
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      commonAreas: [
        ...rec.commonAreas,
        {
          id: `area-${Date.now()}`,
          name: newAreaName.trim(),
          uses: Math.max(0, Number(newAreaUses))
        }
      ]
    }));
    setNewAreaName('');
    setNewAreaUses(10);
  };

  const handleUpdateCommonAreaUses = (areaId, uses) => {
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      commonAreas: rec.commonAreas.map((a) =>
        a.id === areaId ? { ...a, uses: Math.max(0, Number(uses)) } : a
      )
    }));
  };

  const handleDeleteCommonArea = (areaId) => {
    updateCurrentMonthRecord((rec) => ({
      ...rec,
      commonAreas: rec.commonAreas.filter((a) => a.id !== areaId)
    }));
  };

  // --- GESTIÓN DE COMUNIDADES ---
  const openCreateCommunity = () => {
    setEditingCommunity(null);
    setCommunityForm({
      name: '',
      address: '',
      units: 120,
      email: 'administracion@andreuadmin.cl'
    });
    setShowCommunityModal(true);
  };

  const openEditCommunity = () => {
    setEditingCommunity(currentCommunity);
    setCommunityForm({
      name: currentCommunity.name,
      address: currentCommunity.address,
      units: currentCommunity.units,
      email: currentCommunity.email
    });
    setShowCommunityModal(true);
  };

  const handleSaveCommunity = (e) => {
    e.preventDefault();
    if (!communityForm.name.trim()) return;

    if (editingCommunity) {
      setCommunities((prev) =>
        prev.map((c) => {
          if (c.id !== editingCommunity.id) return c;
          const updatedComm = {
            ...c,
            name: communityForm.name.trim(),
            address: communityForm.address.trim(),
            units: Number(communityForm.units) || 1,
            email: communityForm.email.trim()
          };
          saveCommunityToCloud(updatedComm);
          return updatedComm;
        })
      );
      showToast('Datos de la comunidad actualizados en la nube.');
    } else {
      const newId = `com-${Date.now()}`;
      const newComm = {
        id: newId,
        name: communityForm.name.trim(),
        address: communityForm.address.trim() || 'Dirección por definir',
        units: Number(communityForm.units) || 80,
        email: communityForm.email.trim() || 'contacto@andreuadmin.cl',
        maintenanceSchedule: INITIAL_COMMUNITIES[0].maintenanceSchedule.map((m, idx) => ({
          ...m,
          id: `nm-${idx}-${Date.now()}`
        })),
        records: {}
      };
      setCommunities((prev) => [...prev, newComm]);
      saveCommunityToCloud(newComm);
      if (currentUser && !currentUser.allCommunities && currentUser.role !== 'super_admin') {
        const updatedUser = {
          ...currentUser,
          assignedCommunities: [...currentUser.assignedCommunities, newId]
        };
        setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
        saveUserToCloud(updatedUser);
      }
      setSelectedCommunityId(newId);
      showToast(`Comunidad "${newComm.name}" creada y sincronizada.`);
    }
    setShowCommunityModal(false);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCustomLogoUrl(reader.result);
      showToast('Logotipo corporativo actualizado.');
    };
    reader.readAsDataURL(file);
  };

  const handlePrintReport = () => {
    if (!canExportReports) {
      showToast('Tu perfil no tiene permisos para exportar o imprimir informes.');
      return;
    }
    setActiveMode('report');
    setTimeout(() => {
      window.print();
    }, 250);
  };

  // --- CÁLCULOS ANALÍTICOS PARA GRÁFICOS Y KPIs ---
  const maintenanceStats = useMemo(() => {
    const schedule = currentCommunity?.maintenanceSchedule || [];
    let monthOk = 0;
    let monthNo = 0;
    let monthPlanned = 0;

    let annualOk = 0;
    let annualTotalPlanned = 0;

    schedule.forEach((row) => {
      const status = row.months[selectedMonth];
      if (status === 'ok') {
        monthOk++;
        monthPlanned++;
      } else if (status === 'no') {
        monthNo++;
        monthPlanned++;
      } else if (status === 'prog') {
        monthPlanned++;
      }

      row.months.forEach((mStatus) => {
        if (mStatus === 'ok') {
          annualOk++;
          annualTotalPlanned++;
        } else if (mStatus === 'no' || mStatus === 'prog') {
          annualTotalPlanned++;
        }
      });
    });

    const monthRate = monthPlanned > 0 ? Math.round((monthOk / monthPlanned) * 100) : 100;
    const annualRate = annualTotalPlanned > 0 ? Math.round((annualOk / annualTotalPlanned) * 100) : 0;

    return { monthOk, monthNo, monthPlanned, monthRate, annualOk, annualTotalPlanned, annualRate };
  }, [currentCommunity, selectedMonth]);

  const finesAnalytics = useMemo(() => {
    const list = currentRecord.fines || [];
    const totalFines = list.reduce((acc, item) => acc + item.count, 0);
    const enriched = [...list]
      .sort((a, b) => b.count - a.count)
      .map((item) => ({
        ...item,
        percentage: totalFines > 0 ? Number(((item.count / totalFines) * 100).toFixed(1)) : 0
      }));
    const units = currentCommunity?.units || 100;
    const communityIncidencePercent = Number(((totalFines / units) * 100).toFixed(1));
    return { totalFines, enriched, communityIncidencePercent };
  }, [currentRecord.fines, currentCommunity]);

  const commonAreasAnalytics = useMemo(() => {
    const list = currentRecord.commonAreas || [];
    const totalUses = list.reduce((acc, item) => acc + item.uses, 0);
    const enriched = [...list]
      .sort((a, b) => b.uses - a.uses)
      .map((item) => ({
        ...item,
        percentage: totalUses > 0 ? Number(((item.uses / totalUses) * 100).toFixed(1)) : 0
      }));
    const topSpace = enriched[0] || null;
    return { totalUses, enriched, topSpace };
  }, [currentRecord.commonAreas]);

  // Serie anual de morosidad para gráfico de tendencia
  const morosidadTrendData = useMemo(() => {
    const base = Number(currentRecord.morosidadPercent) || 0;
    return MONTHS.map((m, idx) => {
      const saved = currentCommunity?.records?.[`${selectedYear}-${idx}`];
      if (saved && typeof saved.morosidadPercent === 'number') {
        return { month: m, morosidad: saved.morosidadPercent };
      }
      if (idx === selectedMonth) {
        return { month: m, morosidad: base };
      }
      const offset = ((idx - selectedMonth) * -0.25);
      const val = Math.max(1.2, Number((base + offset).toFixed(1)));
      return { month: m, morosidad: idx <= selectedMonth ? val : null };
    });
  }, [currentCommunity, selectedYear, selectedMonth, currentRecord.morosidadPercent]);

  const mailtoHref = useMemo(() => {
    const subject = encodeURIComponent(
      `Requerimiento Residente - ${currentCommunity.name} (${FULL_MONTHS[selectedMonth]} ${selectedYear})`
    );
    const body = encodeURIComponent(
      `Estimada Administración ANDREÜ (${currentCommunity.name}),\n\nJunto con saludar, ingreso el siguiente requerimiento o consulta respecto al informe de ${FULL_MONTHS[selectedMonth]} ${selectedYear}:\n\n- Unidad / Depto:\n- Nombre:\n- Detalle del requerimiento:\n\nAtentamente.`
    );
    return `mailto:${currentCommunity.email}?subject=${subject}&body=${body}`;
  }, [currentCommunity, selectedMonth, selectedYear]);

  const PIE_COLORS = ['#236B88', '#539EB0', '#10B981', '#F59E0B', '#64748B', '#8B5CF6'];

  // Gráfico SVG limpio de tendencia anual de morosidad (sin dependencias externas)
  const renderMorosidadSvgChart = (heightClass = 'h-36') => {
    const validPoints = morosidadTrendData.map((d, i) => ({ ...d, idx: i }));
    const numericVals = validPoints.filter((d) => d.morosidad !== null).map((d) => d.morosidad);
    const maxVal = Math.max(15, ...(numericVals.length ? numericVals : [10])) * 1.15;
    const width = 460;
    const height = 140;
    const padLeft = 30;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const coords = validPoints
      .filter((d) => d.morosidad !== null)
      .map((d) => {
        const x = padLeft + (d.idx / 11) * plotW;
        const y = padTop + plotH - (d.morosidad / maxVal) * plotH;
        return { ...d, x, y };
      });

    const linePath = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    return (
      <div className={`${heightClass} w-full`}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="morosidadSvgGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#539EB0" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#539EB0" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((t, i) => {
            const y = padTop + plotH * (1 - t);
            const label = Math.round(maxVal * t);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />
                <text x={padLeft - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#64748B">
                  {label}%
                </text>
              </g>
            );
          })}

          {validPoints.map((d) => {
            const x = padLeft + (d.idx / 11) * plotW;
            return (
              <text
                key={d.month}
                x={x}
                y={height - 6}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={d.idx === selectedMonth ? '700' : '500'}
                fill={d.idx === selectedMonth ? '#236B88' : '#64748B'}
              >
                {d.month}
              </text>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#morosidadSvgGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#236B88"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((pt) => (
            <g key={pt.month}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={pt.idx === selectedMonth ? 4.5 : 3}
                fill={pt.idx === selectedMonth ? '#236B88' : '#539EB0'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              {pt.idx === selectedMonth && (
                <text
                  x={pt.x}
                  y={pt.y - 8}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="800"
                  fill="#236B88"
                >
                  {pt.morosidad}%
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    );
  };

  // Gráfico Donut SVG para distribución de espacios comunes
  const renderCommonAreasDonutSvg = () => {
    const items = commonAreasAnalytics.enriched;
    const total = commonAreasAnalytics.totalUses;
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    let cumulativePercent = 0;

    return (
      <div className="h-52 w-full flex items-center justify-center">
        <svg viewBox="0 0 160 160" className="w-48 h-48">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="22" />
          {total > 0 &&
            items.map((item, idx) => {
              const fraction = item.uses / total;
              const strokeDasharray = `${fraction * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativePercent * circumference;
              cumulativePercent += fraction;
              return (
                <circle
                  key={item.id}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={PIE_COLORS[idx % PIE_COLORS.length]}
                  strokeWidth="22"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 80 80)"
                />
              );
            })}
          <text
            x="80"
            y="76"
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            fill="#236B88"
          >
            {total}
          </text>
          <text x="80" y="92" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748B">
            usos totales
          </text>
        </svg>
      </div>
    );
  };

  // =========================================================================
  // PANTALLA DE PORTAL DE ACCESO (LOGIN / SELECCIÓN DE ROL)
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-[#F8FAFC] to-[#539EB0]/15 flex flex-col justify-between p-4 sm:p-6">
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#236B88] text-white px-4 py-3 rounded-xl shadow-xl">
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
            <span className="text-sm font-medium">{toastMessage}</span>
          </div>
        )}

        <div className="max-w-5xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
          {/* Columna Izquierda: Identidad Corporativa */}
          <div className="lg:col-span-6 bg-gradient-to-br from-[#236B88] to-[#539EB0] p-7 sm:p-10 text-white flex flex-col justify-between">
            <div>
              <div className="bg-white rounded-2xl p-4 inline-block shadow-md">
                <AndreuLogo customLogoUrl={customLogoUrl} className="h-12 sm:h-14" />
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-6">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
                  <Shield className="w-3.5 h-3.5" />
                  Portal Corporativo de Gestión
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
                    cloudStatus === 'connected'
                      ? 'bg-emerald-500/25 text-emerald-100'
                      : cloudStatus === 'error'
                      ? 'bg-red-500/25 text-red-100'
                      : 'bg-white/15 text-teal-100'
                  }`}
                >
                  {cloudStatus === 'connected' && <Cloud className="w-3.5 h-3.5" />}
                  {cloudStatus === 'connecting' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {cloudStatus === 'error' && <CloudOff className="w-3.5 h-3.5" />}
                  <span>
                    {cloudStatus === 'connected'
                      ? 'Firebase Conectado'
                      : cloudStatus === 'error'
                      ? 'Modo Local'
                      : 'Conectando Nube...'}
                  </span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold mt-3 leading-tight">
                Plataforma Integral de Comunidades y Reportes
              </h1>
              <p className="text-sm text-teal-50/90 mt-2 leading-relaxed">
                Administra usuarios, asigna comunidades residenciales, controla cronogramas anuales de mantención y emite informes ejecutivos bajo la Ley 21.442.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/20 text-xs text-teal-100/90 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-teal-200" />
              <span>
                Sincronización en tiempo real • Proyecto: {firebaseConfig.projectId}
              </span>
            </div>
          </div>

          {/* Columna Derecha: Formulario de Autenticación */}
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto">
              <div className="flex items-center gap-2 text-[#236B88] font-bold text-sm mb-2">
                <Lock className="w-4 h-4" />
                <span>Autenticación Segura</span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">Iniciar Sesión</h2>
              <p className="text-sm text-slate-500 mt-1">
                Ingresa con tu correo asignado por la administración para acceder a tus comunidades.
              </p>

              {loginError && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="usuario@andreuadmin.cl"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#236B88] hover:bg-[#1b546b] text-white font-bold text-sm py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Ingresar al Portal ANDREÜ</span>
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                <span>Total usuarios registrados: {users.length}</span>
                <span>Comunidades activas: {communities.length}</span>
              </div>
            </div>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-400 mt-6">
          ANDREÜ Asesoría y Administración. • Portal de Control de Acceso y Reportes Residenciales
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #ffffff !important; }
          .print-container {
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
          .page-break-inside-avoid {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#236B88] text-white px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* BARRA SUPERIOR CORPORATIVA Y CONTROLES GLOBALES */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        {/* Sub-barra de Sesión Activa y Control de Usuarios */}
        <div className="bg-[#236B88] text-white text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Sesión activa: <strong>{currentUser.name}</strong>
              </span>
              <span className="hidden sm:inline text-teal-200">({currentUser.email})</span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                {ROLE_PRESETS[currentUser.role]?.shortLabel}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Indicador de Estado de Sincronización Firebase */}
              <span
                title={cloudErrorMsg || `Proyecto Firebase: ${firebaseConfig.projectId}`}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  cloudStatus === 'connected'
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : cloudStatus === 'error'
                    ? 'bg-red-500/25 text-red-200'
                    : 'bg-white/15 text-teal-100'
                }`}
              >
                {cloudStatus === 'connected' && <Cloud className="w-3 h-3" />}
                {cloudStatus === 'connecting' && <Loader2 className="w-3 h-3 animate-spin" />}
                {cloudStatus === 'error' && <CloudOff className="w-3 h-3" />}
                <span className="hidden sm:inline">
                  {cloudStatus === 'connected'
                    ? 'Nube Sincronizada'
                    : cloudStatus === 'error'
                    ? 'Sin conexión nube'
                    : 'Conectando...'}
                </span>
              </span>

              <span className="hidden md:inline text-teal-100">
                Acceso:{' '}
                <strong>
                  {currentUser.allCommunities || currentUser.role === 'super_admin'
                    ? `Todas (${communities.length})`
                    : `${accessibleCommunities.length} comunidad(es)`}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white font-semibold px-2.5 py-1 rounded-lg transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cerrar Sesión / Cambiar Usuario</span>
              </button>
            </div>
          </div>
        </div>

        {/* Barra Principal de Navegación */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AndreuLogo customLogoUrl={customLogoUrl} className="h-11 sm:h-12" />
              {canEditMonthlyData && (
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Subir logotipo personalizado"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#236B88] bg-slate-100 hover:bg-slate-200/70 px-2.5 py-2 rounded-lg transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Logo</span>
                  </button>
                  {customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomLogoUrl(null)}
                      title="Restaurar logo oficial ANDREÜ"
                      className="p-2 text-slate-500 hover:text-red-600 bg-slate-100 rounded-lg transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Selectores de Comunidad, Período y Cambio de Vista */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Selector Comunidad */}
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Building2 className="w-4 h-4 text-[#236B88] mr-2 shrink-0" />
                <select
                  value={effectiveSelectedCommunityId}
                  onChange={(e) => setSelectedCommunityId(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none pr-2 max-w-[200px] sm:max-w-[230px]"
                >
                  {accessibleCommunities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {canEditMonthlyData && (
                  <button
                    type="button"
                    onClick={openEditCommunity}
                    title="Editar datos y correo de esta comunidad"
                    className="p-1 text-slate-400 hover:text-[#236B88] transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                {canManageUsers && (
                  <button
                    type="button"
                    onClick={openCreateCommunity}
                    title="Agregar nueva comunidad residencial"
                    className="ml-1 p-1 bg-[#236B88] text-white rounded-md hover:bg-[#1b546b] transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Selector Mes y Año */}
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 gap-1.5">
                <Calendar className="w-4 h-4 text-[#539EB0] shrink-0" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none"
                >
                  {FULL_MONTHS.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-transparent text-sm font-semibold text-slate-600 focus:outline-none"
                >
                  <option value={2025}>2025</option>
                  <option value={2026}>2026</option>
                  <option value={2027}>2027</option>
                </select>
              </div>

              {/* Toggle Modos: Usuarios | Editor | Vista Informe */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveMode('users')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    activeMode === 'users'
                      ? 'bg-[#236B88] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Usuarios</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('editor')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    activeMode === 'editor'
                      ? 'bg-white text-[#236B88] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{isReadOnlyUser ? 'Datos (Lectura)' : 'Ingreso Mensual'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('report')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    activeMode === 'report'
                      ? 'bg-[#236B88] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Ver Informe</span>
                </button>
              </div>

              {/* Botón Imprimir / PDF */}
              {canExportReports && (
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl shadow-sm transition"
                >
                  <Printer className="w-4 h-4" />
                  <span className="hidden sm:inline">PDF</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* MODO 0: PORTAL DE GESTIÓN DE USUARIOS (ASIGNAR, MODIFICAR, ELIMINAR)  */}
      {/* ===================================================================== */}
      {activeMode === 'users' && (
        <main className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="bg-gradient-to-r from-[#236B88] to-[#539EB0] rounded-2xl p-5 sm:p-6 text-white shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-teal-100 text-xs font-bold uppercase tracking-wider">
                <Shield className="w-4 h-4" />
                <span>Portal de Control de Acceso y Perfiles</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">
                Administración de Usuarios y Permisos
              </h1>
              <p className="text-sm text-teal-50/90 mt-1">
                Asigna cuentas a administradores y comités, define permisos granulares y vincula comunidades residenciales.
              </p>
            </div>

            {canManageUsers ? (
              <button
                type="button"
                onClick={openCreateUserModal}
                className="self-start md:self-center inline-flex items-center gap-2 bg-white text-[#236B88] hover:bg-teal-50 font-bold text-sm px-5 py-3 rounded-xl shadow-lg transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Asignar Nuevo Usuario</span>
              </button>
            ) : (
              <div className="bg-white/15 border border-white/25 rounded-xl px-4 py-3 text-xs max-w-xs">
                <strong>Modo Consulta:</strong> Tu perfil ({ROLE_PRESETS[currentUser.role]?.shortLabel}) no tiene privilegios para crear o eliminar usuarios.
              </div>
            )}
          </div>

          {/* KPIs de Usuarios */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Total Usuarios Registrados</span>
              <div className="flex items-center justify-between mt-2">
                <span className="text-2xl font-extrabold text-[#236B88]">{userStats.total}</span>
                <Users className="w-5 h-5 text-[#539EB0]" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Cuentas Activas</span>
              <div className="flex items-center justify-between mt-2">
                <span className="text-2xl font-extrabold text-emerald-600">{userStats.active}</span>
                <UserCheck className="w-5 h-5 text-emerald-500" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Equipo Administración</span>
              <div className="flex items-center justify-between mt-2">
                <span className="text-2xl font-extrabold text-slate-800">{userStats.admins}</span>
                <ShieldCheck className="w-5 h-5 text-[#236B88]" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Comités de Administración</span>
              <div className="flex items-center justify-between mt-2">
                <span className="text-2xl font-extrabold text-amber-600">{userStats.committee}</span>
                <Building2 className="w-5 h-5 text-amber-500" />
              </div>
            </div>
          </div>

          {/* Barra de Filtros y Tabla */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
            <div className="flex flex-col md:flex-row gap-3 mb-5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Buscar por nombre, correo, cargo o comunidad asignada..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">Todos los Roles</option>
                <option value="super_admin">Super Administrador</option>
                <option value="community_admin">Administrador de Comunidad</option>
                <option value="committee_viewer">Comité / Consulta</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">Todos los Estados</option>
                <option value="active">Activos</option>
                <option value="suspended">Suspendidos</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-bold uppercase text-slate-600">
                    <th className="py-3 px-4">Usuario / Cargo</th>
                    <th className="py-3 px-4">Rol & Permisos</th>
                    <th className="py-3 px-4">Comunidades Asignadas</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const roleInfo = ROLE_PRESETS[u.role] || ROLE_PRESETS.community_admin;
                    const assignedComms = communities.filter((c) =>
                      u.assignedCommunities.includes(c.id)
                    );
                    const isSelf = u.id === currentUser.id;

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#236B88] text-white font-bold flex items-center justify-center text-xs shrink-0">
                              {u.name
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">
                                    Tú
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                              <div className="text-[11px] text-[#236B88] font-medium">{u.position}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${roleInfo.badgeClass}`}
                          >
                            {roleInfo.shortLabel}
                          </span>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {u.permissions.manageUsers && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                Usuarios
                              </span>
                            )}
                            {u.permissions.editMonthlyData && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                Editar Informe
                              </span>
                            )}
                            {u.permissions.editMaintenance && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                Mantenciones
                              </span>
                            )}
                            {u.permissions.exportReports && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                PDF
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {u.allCommunities || u.role === 'super_admin' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#236B88] bg-[#539EB0]/15 px-2.5 py-1 rounded-lg">
                              <Building2 className="w-3.5 h-3.5" />
                              Todas las comunidades ({communities.length})
                            </span>
                          ) : assignedComms.length === 0 ? (
                            <span className="text-xs text-red-500 font-medium">
                              Sin comunidades asignadas
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {assignedComms.map((c) => (
                                <span
                                  key={c.id}
                                  className="text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md"
                                >
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Activo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              Suspendido
                            </span>
                          )}
                          <p className="text-[10px] text-slate-400 mt-1">{u.lastAccess}</p>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {canManageUsers ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditUserModal(u)}
                                title="Modificar usuario, permisos o comunidades"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#236B88] bg-[#539EB0]/15 hover:bg-[#539EB0]/25 px-2.5 py-1.5 rounded-lg transition"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Modificar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                title={
                                  u.status === 'active'
                                    ? 'Suspender acceso'
                                    : 'Reactivar acceso'
                                }
                                className={`p-1.5 rounded-lg border transition ${
                                  u.status === 'active'
                                    ? 'text-amber-600 border-amber-200 hover:bg-amber-50'
                                    : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                                }`}
                              >
                                {u.status === 'active' ? (
                                  <UserX className="w-4 h-4" />
                                ) : (
                                  <UserCheck className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setUserToDelete(u)}
                                title="Eliminar usuario"
                                className="p-1.5 text-red-600 border border-red-200 hover:bg-red-50 rounded-lg transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Solo lectura</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bitácora de Auditoría */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-bold text-[#236B88] flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-[#539EB0]" />
              Bitácora de Seguridad y Cambios de Usuarios
            </h2>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div>
                    <span className="font-bold text-[#236B88]">{log.action}: </span>
                    <span className="text-slate-700">{log.detail}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    Por {log.actor} • {log.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ===================================================================== */}
      {/* MODO 1: PANEL DE INGRESO Y SIMULACIÓN MENSUAL                         */}
      {/* ===================================================================== */}
      {activeMode === 'editor' && (
        <main className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {isReadOnlyUser && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900">
              <div className="flex items-center gap-3">
                <Eye className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="text-xs sm:text-sm">
                  <strong>Perfil de Solo Lectura ({ROLE_PRESETS[currentUser.role]?.shortLabel}):</strong>{' '}
                  Puedes revisar toda la información de tu comunidad asignada, pero la edición está restringida a la Administración.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveMode('report')}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shrink-0"
              >
                Ir a Vista Informe Ejecutivo
              </button>
            </div>
          )}

          {/* Banner Resumen de Comunidad Activa + KPIs en tiempo real */}
          <div className="bg-gradient-to-r from-[#236B88] to-[#539EB0] rounded-2xl p-5 sm:p-6 text-white shadow-md">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-teal-100 text-xs font-semibold uppercase tracking-wider">
                  <span>Simulador de Gestión Mensual</span>
                  <span>•</span>
                  <span>
                    {FULL_MONTHS[selectedMonth]} {selectedYear}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold mt-1">{currentCommunity.name}</h1>
                <p className="text-sm text-teal-50/90 mt-0.5">
                  {currentCommunity.address} • {currentCommunity.units} unidades • Contacto:{' '}
                  {currentCommunity.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveMode('report')}
                className="self-start md:self-center inline-flex items-center gap-2 bg-white text-[#236B88] hover:bg-teal-50 font-bold text-sm px-5 py-3 rounded-xl shadow-lg transition"
              >
                <span>Generar Informe Ejecutivo</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Tarjetas KPI rápidas */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
              <div className="bg-white/15 backdrop-blur-xs rounded-xl p-3.5 border border-white/20">
                <span className="text-xs text-teal-100">Mantenciones {MONTHS[selectedMonth]}</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold">{maintenanceStats.monthRate}%</span>
                  <span className="text-xs bg-emerald-400/25 text-emerald-100 px-2 py-0.5 rounded-full">
                    {maintenanceStats.monthOk}/{maintenanceStats.monthPlanned} OK
                  </span>
                </div>
              </div>

              <div className="bg-white/15 backdrop-blur-xs rounded-xl p-3.5 border border-white/20">
                <span className="text-xs text-teal-100">Morosidad Mensual</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold">{currentRecord.morosidadPercent}%</span>
                  <span className="text-xs text-teal-100">
                    Ant: {currentRecord.previousMorosidadPercent}%
                  </span>
                </div>
              </div>

              <div className="bg-white/15 backdrop-blur-xs rounded-xl p-3.5 border border-white/20">
                <span className="text-xs text-teal-100">Multas Cursadas (Anónimas)</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold">{finesAnalytics.totalFines}</span>
                  <span className="text-xs text-teal-100">
                    {finesAnalytics.communityIncidencePercent}% unid.
                  </span>
                </div>
              </div>

              <div className="bg-white/15 backdrop-blur-xs rounded-xl p-3.5 border border-white/20">
                <span className="text-xs text-teal-100">Uso Espacios Comunes</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold">{commonAreasAnalytics.totalUses}</span>
                  <span className="text-xs text-teal-100 truncate max-w-[110px]">
                    {commonAreasAnalytics.topSpace ? commonAreasAnalytics.topSpace.name : 'Sin registros'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* MÓDULO 2: CRONOGRAMA ANUAL DE MANTENCIONES (CHECK / X / PROGRAMADA) */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#539EB0]" />
                  Planificación Anual de Mantenciones ({selectedYear})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Haz clic sobre cada celda mensual para alternar entre:{' '}
                  <span className="font-semibold text-emerald-600">✓ Realizada</span>,{' '}
                  <span className="font-semibold text-red-600">✕ No realizada</span>,{' '}
                  <span className="font-semibold text-slate-600">- Programada</span> o vacío.
                </p>
              </div>

              {/* Leyenda interactiva */}
              <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="w-5 h-5 rounded bg-emerald-100 text-emerald-600 inline-flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  Realizada
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                  <span className="w-5 h-5 rounded bg-red-100 text-red-600 inline-flex items-center justify-center">
                    <X className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  No realizada
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                  <span className="w-5 h-5 rounded bg-slate-200/70 text-slate-700 inline-flex items-center justify-center font-bold">
                    -
                  </span>
                  Programada
                </span>
              </div>
            </div>

            {/* Tabla Calendario Anual */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700 w-64">
                      Sistema / Equipamiento
                    </th>
                    {MONTHS.map((m, idx) => (
                      <th
                        key={m}
                        onClick={() => setSelectedMonth(idx)}
                        className={`py-3 px-2 text-center font-bold cursor-pointer transition ${
                          idx === selectedMonth
                            ? 'bg-[#236B88] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {m}
                      </th>
                    ))}
                    <th className="py-3 px-2 text-center font-semibold text-slate-500 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentCommunity.maintenanceSchedule.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-4 font-medium text-slate-800">{row.name}</td>
                      {row.months.map((status, mIdx) => {
                        const isCurrentCol = mIdx === selectedMonth;
                        return (
                          <td
                            key={mIdx}
                            className={`p-1.5 text-center border-l border-slate-100 ${
                              isCurrentCol ? 'bg-[#539EB0]/10' : ''
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!canEditMaintenance}
                              onClick={() => canEditMaintenance && cycleMaintenanceCell(row.id, mIdx)}
                              title={
                                canEditMaintenance
                                  ? `${row.name} - ${FULL_MONTHS[mIdx]}: Clic para cambiar estado`
                                  : 'Sin permiso para editar cronograma'
                              }
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center font-bold transition ${
                                canEditMaintenance ? 'transform active:scale-95' : 'cursor-default'
                              } ${
                                status === 'ok'
                                  ? 'bg-emerald-500/15 text-emerald-600 border border-emerald-300'
                                  : status === 'no'
                                  ? 'bg-red-500/15 text-red-600 border border-red-300'
                                  : status === 'prog'
                                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                  : 'bg-transparent text-slate-300 border border-dashed border-slate-200'
                              }`}
                            >
                              {status === 'ok' && <Check className="w-4 h-4 stroke-[3]" />}
                              {status === 'no' && <X className="w-4 h-4 stroke-[3]" />}
                              {status === 'prog' && <span>-</span>}
                              {status === '' && <span className="text-[10px]">·</span>}
                            </button>
                          </td>
                        );
                      })}
                      <td className="p-1.5 text-center">
                        {canEditMaintenance && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMaintenanceRow(row.id)}
                            title="Eliminar ítem"
                            className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canEditMaintenance && (
              <form onSubmit={handleAddMaintenanceRow} className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newMaintItem}
                  onChange={(e) => setNewMaintItem(e.target.value)}
                  placeholder="Agregar nuevo equipo o mantención (ej. Red húmeda y seca, Calderas, Portón automático)..."
                  className="flex-1 text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#236B88] hover:bg-[#1b546b] text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar Ítem</span>
                </button>
              </form>
            )}
          </section>

          {/* GRID DE 2 COLUMNAS PARA LOS DEMÁS MÓDULOS */}
          <fieldset disabled={!canEditMonthlyData} className="contents">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* MÓDULO 1: NOVEDADES DEL MES */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col">
                <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2 mb-1">
                  <Sparkles className="w-5 h-5 text-[#539EB0]" />
                  Novedades del Mes ({FULL_MONTHS[selectedMonth]})
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Registra hitos operativos, mejoras, comunicados o trabajos relevantes ocurridos en la comunidad.
                </p>

                <div className="space-y-2.5 flex-1 mb-4">
                  {currentRecord.news.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                      No hay novedades registradas aún para {FULL_MONTHS[selectedMonth]}.
                    </div>
                  ) : (
                    currentRecord.news.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#539EB0]/15 text-[#236B88]">
                              {item.category}
                            </span>
                            <h3 className="text-sm font-bold text-slate-800">{item.title}</h3>
                          </div>
                          {item.detail && (
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                          )}
                        </div>
                        {canEditMonthlyData && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNews(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {canEditMonthlyData && (
                  <form onSubmit={handleAddNews} className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={newNewsCategory}
                        onChange={(e) => setNewNewsCategory(e.target.value)}
                        className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:outline-none"
                      >
                        <option value="Comunidad">Comunidad</option>
                        <option value="Seguridad">Seguridad</option>
                        <option value="Mejora">Mejora</option>
                        <option value="Mantención">Mantención</option>
                        <option value="Administración">Administración</option>
                      </select>
                      <input
                        type="text"
                        value={newNewsTitle}
                        onChange={(e) => setNewNewsTitle(e.target.value)}
                        placeholder="Título de la novedad..."
                        className="sm:col-span-2 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newNewsDetail}
                        onChange={(e) => setNewNewsDetail(e.target.value)}
                        placeholder="Descripción breve (opcional)..."
                        className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 bg-[#236B88] hover:bg-[#1b546b] text-white text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </form>
                )}
              </section>

              {/* MÓDULO 3: NORMATIVA A RECORDAR – LEY 21.442 */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col">
                <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2 mb-1">
                  <Scale className="w-5 h-5 text-[#539EB0]" />
                  Normativa a Recordar (Ley 21.442)
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Selecciona citas frecuentes de la Ley de Copropiedad Inmobiliaria y/o redacta un recordatorio personalizado.
                </p>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {LEY_21442_TEMPLATES.map((tpl) => {
                    const active = currentRecord.selectedLaws.includes(tpl.id);
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => canEditMonthlyData && toggleLawTemplate(tpl.id)}
                        className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border transition flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#236B88] text-white border-[#236B88] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#539EB0]'
                        }`}
                      >
                        {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{tpl.category}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 mb-3 max-h-40 overflow-y-auto pr-1">
                  {LEY_21442_TEMPLATES.filter((t) => currentRecord.selectedLaws.includes(t.id)).map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-xl bg-[#539EB0]/10 border border-[#539EB0]/30 text-xs text-slate-700"
                    >
                      <span className="font-bold text-[#236B88] block mb-0.5">{t.title}</span>
                      {t.text}
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Redacción manual / Nota adicional del Reglamento Interno:
                  </label>
                  <textarea
                    rows={2}
                    value={currentRecord.customLawNote}
                    onChange={(e) => updateCurrentMonthRecord({ customLawNote: e.target.value })}
                    placeholder="Escribe aquí una cita o recordatorio específico para esta comunidad..."
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>
              </section>

              {/* MÓDULO 4: MULTAS DEL MES (SIN DATOS DE RESIDENTES) */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                      Multas del Mes (Estadística Anónima)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Porcentaje por causal frecuente sin identificar departamentos ni residentes.
                    </p>
                  </div>
                  <div className="text-right bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    <span className="block text-[10px] font-bold uppercase text-amber-700">
                      Incidencia s/ Total Unid.
                    </span>
                    <span className="text-base font-extrabold text-amber-800">
                      {finesAnalytics.communityIncidencePercent}% ({finesAnalytics.totalFines})
                    </span>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {finesAnalytics.enriched.map((fine) => (
                    <div
                      key={fine.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-800 truncate">{fine.reason}</p>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div
                            className="bg-[#236B88] h-full rounded-full transition-all"
                            style={{ width: `${fine.percentage}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-[#236B88] w-14 text-right">
                          {fine.percentage}%
                        </span>
                        <div className="flex items-center bg-white border border-slate-200 rounded-lg">
                          {canEditMonthlyData && (
                            <button
                              type="button"
                              onClick={() => handleUpdateFineCount(fine.id, -1)}
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                            >
                              -
                            </button>
                          )}
                          <span className="px-2.5 py-1 text-xs font-bold text-slate-800">{fine.count}</span>
                          {canEditMonthlyData && (
                            <button
                              type="button"
                              onClick={() => handleUpdateFineCount(fine.id, 1)}
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                            >
                              +
                            </button>
                          )}
                        </div>
                        {canEditMonthlyData && (
                          <button
                            type="button"
                            onClick={() => handleDeleteFine(fine.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {canEditMonthlyData && (
                  <form onSubmit={handleAddFine} className="flex gap-2">
                    <input
                      type="text"
                      value={newFineReason}
                      onChange={(e) => setNewFineReason(e.target.value)}
                      placeholder="Nueva causal frecuente (ej. Uso indebido de ducto)..."
                      className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                    <input
                      type="number"
                      min="1"
                      value={newFineCount}
                      onChange={(e) => setNewFineCount(e.target.value)}
                      className="w-16 text-xs text-center font-bold border border-slate-200 rounded-xl px-2 py-2"
                    />
                    <button
                      type="submit"
                      className="bg-[#236B88] hover:bg-[#1b546b] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </section>

              {/* MÓDULO 5: MOROSIDAD MENSUAL (%) */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2 mb-1">
                  <BarChart3 className="w-5 h-5 text-[#539EB0]" />
                  Indicador de Morosidad Mensual (%)
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Ingresa el porcentaje de morosidad del mes actual y compara con el período anterior.
                </p>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Morosidad {FULL_MONTHS[selectedMonth]} (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={currentRecord.morosidadPercent}
                      onChange={(e) =>
                        updateCurrentMonthRecord({
                          morosidadPercent: Math.max(0, Math.min(100, Number(e.target.value)))
                        })
                      }
                      className="w-full text-xl font-extrabold text-[#236B88] bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Morosidad Mes Anterior (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={currentRecord.previousMorosidadPercent}
                      onChange={(e) =>
                        updateCurrentMonthRecord({
                          previousMorosidadPercent: Math.max(0, Math.min(100, Number(e.target.value)))
                        })
                      }
                      className="w-full text-xl font-extrabold text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                  </div>
                </div>

                <div className="mb-3">{renderMorosidadSvgChart('h-36')}</div>

                <input
                  type="text"
                  value={currentRecord.morosidadNotes}
                  onChange={(e) => updateCurrentMonthRecord({ morosidadNotes: e.target.value })}
                  placeholder="Observación de cobranza o acuerdos de pago del mes..."
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                />
              </section>
            </div>

            {/* MÓDULO 6: USO DE ESPACIOS COMUNES */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#236B88] flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#539EB0]" />
                    Uso de Espacios Comunes ({FULL_MONTHS[selectedMonth]})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Registra las reservas o accesos mensuales por recinto para calcular participación porcentual.
                  </p>
                </div>
                <span className="text-xs font-bold bg-[#236B88]/10 text-[#236B88] px-3 py-1.5 rounded-xl">
                  Total registros del mes: {commonAreasAnalytics.totalUses} usos
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-2.5">
                  {commonAreasAnalytics.enriched.map((area, index) => (
                    <div
                      key={area.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 truncate">{area.name}</span>
                            <span className="text-xs font-extrabold text-[#236B88] ml-2">
                              {area.percentage}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${area.percentage}%`,
                                backgroundColor: PIE_COLORS[index % PIE_COLORS.length]
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          min="0"
                          value={area.uses}
                          onChange={(e) => handleUpdateCommonAreaUses(area.id, e.target.value)}
                          className="w-16 text-center text-xs font-bold border border-slate-200 bg-white rounded-lg py-1.5"
                        />
                        <span className="text-xs text-slate-500">usos</span>
                        {canEditMonthlyData && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCommonArea(area.id)}
                            className="p-1 text-slate-400 hover:text-red-500 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {canEditMonthlyData && (
                    <form onSubmit={handleAddCommonArea} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={newAreaName}
                        onChange={(e) => setNewAreaName(e.target.value)}
                        placeholder="Agregar espacio común (ej. Sala Cine, Bicicletero, Terraza)..."
                        className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                      />
                      <input
                        type="number"
                        min="0"
                        value={newAreaUses}
                        onChange={(e) => setNewAreaUses(e.target.value)}
                        className="w-20 text-xs text-center font-bold border border-slate-200 rounded-xl px-2 py-2"
                      />
                      <button
                        type="submit"
                        className="bg-[#236B88] hover:bg-[#1b546b] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </form>
                  )}
                </div>

                <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-3">
                  <div className="text-xs font-bold text-[#236B88]">
                    Comparativa Visual de Frecuencia
                  </div>
                  {commonAreasAnalytics.enriched.map((area, idx) => (
                    <div key={area.id} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                        <span className="truncate pr-2">{area.name}</span>
                        <span className="shrink-0 font-bold text-[#236B88]">
                          {area.uses} ({area.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-200 rounded-md overflow-hidden">
                        <div
                          className="h-full rounded-md transition-all"
                          style={{
                            width: `${area.percentage}%`,
                            backgroundColor: PIE_COLORS[idx % PIE_COLORS.length]
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </fieldset>
        </main>
      )}

      {/* ===================================================================== */}
      {/* MODO 2: VISTA PREVIA DE INFORME EJECUTIVO / IMPRESIÓN PDF             */}
      {/* ===================================================================== */}
      {activeMode === 'report' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {!isReadOnlyUser && (
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveMode('editor')}
                className="text-xs sm:text-sm font-semibold text-[#236B88] hover:underline flex items-center gap-1"
              >
                ← Volver al panel de edición
              </button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Documento listo para enviar a copropietarios o guardar como PDF
                </span>
                {canExportReports && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 bg-[#236B88] hover:bg-[#1b546b] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl shadow transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / Guardar PDF</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* HOJA EJECUTIVA DEL INFORME */}
          <article className="print-container bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
            {/* 1. ENCABEZADO CORPORATIVO DEL INFORME */}
            <div className="border-b-4 border-[#539EB0] bg-gradient-to-r from-white via-slate-50 to-[#539EB0]/10 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <AndreuLogo customLogoUrl={customLogoUrl} className="h-16 sm:h-20" />
                </div>

                <div className="sm:text-right">
                  <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#236B88] bg-[#539EB0]/15 px-3 py-1 rounded-full">
                    Informe Mensual de Gestión
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                    {currentCommunity.name}
                  </h1>
                  <p className="text-sm font-semibold text-[#236B88] mt-0.5">
                    Período: {FULL_MONTHS[selectedMonth]} {selectedYear}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {currentCommunity.address} • {currentCommunity.units} Unidades
                  </p>
                </div>
              </div>

              {/* Resumen Ejecutivo en 4 KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-200/80">
                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Cumplimiento Mantenciones
                  </span>
                  <span className="text-xl font-extrabold text-emerald-600">
                    {maintenanceStats.monthRate}%
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {maintenanceStats.monthOk} de {maintenanceStats.monthPlanned} en {MONTHS[selectedMonth]}
                  </span>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Morosidad del Mes
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-extrabold text-[#236B88]">
                      {currentRecord.morosidadPercent}%
                    </span>
                    {currentRecord.morosidadPercent <= currentRecord.previousMorosidadPercent ? (
                      <TrendingDown className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <TrendingUp className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 block">
                    Mes anterior: {currentRecord.previousMorosidadPercent}%
                  </span>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Multas Cursadas
                  </span>
                  <span className="text-xl font-extrabold text-amber-600">
                    {finesAnalytics.communityIncidencePercent}%
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {finesAnalytics.totalFines} infracciones registradas
                  </span>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Espacio Más Utilizado
                  </span>
                  <span className="text-base font-extrabold text-slate-800 truncate block">
                    {commonAreasAnalytics.topSpace ? commonAreasAnalytics.topSpace.name : 'N/A'}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {commonAreasAnalytics.topSpace
                      ? `${commonAreasAnalytics.topSpace.percentage}% (${commonAreasAnalytics.topSpace.uses} usos)`
                      : 'Sin datos'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {/* 2. NOVEDADES DEL MES */}
              <section className="page-break-inside-avoid">
                <h2 className="text-lg font-extrabold text-[#236B88] border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#539EB0]" />
                  1. Novedades y Gestión Operativa del Mes
                </h2>
                {currentRecord.news.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">
                    Durante {FULL_MONTHS[selectedMonth]} {selectedYear} la comunidad operó con normalidad sin novedades extraordinarias.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {currentRecord.news.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                      >
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#236B88] text-white mb-1.5">
                          {item.category}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        {item.detail && (
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 3. PLANIFICACIÓN DE MANTENCIONES SEGÚN CALENDARIO ANUAL */}
              <section className="page-break-inside-avoid">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2 mb-4">
                  <h2 className="text-lg font-extrabold text-[#236B88]">
                    2. Planificación de mantenciones según calendario ({selectedYear})
                  </h2>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                      <Check className="w-4 h-4 stroke-[3]" /> Realizada
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-red-600">
                      <X className="w-4 h-4 stroke-[3]" /> No realizada
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                      - Programada
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="text-left py-2.5 px-3.5 font-bold text-slate-700">
                          Sistema / Servicio
                        </th>
                        {MONTHS.map((m, idx) => (
                          <th
                            key={m}
                            className={`py-2.5 px-1.5 text-center font-bold ${
                              idx === selectedMonth
                                ? 'bg-[#236B88] text-white'
                                : 'text-slate-700'
                            }`}
                          >
                            {m}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80">
                      {currentCommunity.maintenanceSchedule.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 px-3.5 font-medium text-slate-800">{row.name}</td>
                          {row.months.map((status, mIdx) => (
                            <td
                              key={mIdx}
                              className={`py-2 px-1 text-center border-l border-slate-100 ${
                                mIdx === selectedMonth ? 'bg-[#539EB0]/10' : ''
                              }`}
                            >
                              {status === 'ok' && (
                                <span
                                  title="Realizada"
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 font-extrabold"
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </span>
                              )}
                              {status === 'no' && (
                                <span
                                  title="No realizada"
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-red-50 text-red-600 font-extrabold"
                                >
                                  <X className="w-4 h-4 stroke-[3]" />
                                </span>
                              )}
                              {status === 'prog' && (
                                <span className="text-slate-700 font-bold">-</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 4. MULTAS DEL MES Y MOROSIDAD */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 page-break-inside-avoid">
                {/* Multas del mes (sin información de residentes) */}
                <section className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60">
                  <h2 className="text-base font-extrabold text-[#236B88] flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    3. Multas del Mes (Estadística General)
                  </h2>
                  <p className="text-[11px] text-slate-500 mb-3">
                    Distribución porcentual por causal frecuente. Resguarda privacidad de residentes.
                  </p>

                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 mb-3">
                    <span className="text-xs font-semibold text-slate-600">
                      Porcentaje sobre total de unidades:
                    </span>
                    <span className="text-lg font-extrabold text-amber-600">
                      {finesAnalytics.communityIncidencePercent}%
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {finesAnalytics.enriched.map((fine) => (
                      <div key={fine.id}>
                        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                          <span>{fine.reason}</span>
                          <span className="text-[#236B88] font-bold">{fine.percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#539EB0] h-full rounded-full"
                            style={{ width: `${fine.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Morosidad mensual */}
                <section className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-[#236B88] flex items-center gap-2 mb-1">
                      <BarChart3 className="w-4 h-4 text-[#539EB0]" />
                      4. Evolución de Morosidad (%)
                    </h2>
                    <p className="text-[11px] text-slate-500 mb-3">
                      Índice de morosidad de gastos comunes al cierre de {FULL_MONTHS[selectedMonth]}.
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 mb-3">
                      <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Mes Actual
                        </span>
                        <span className="text-2xl font-extrabold text-[#236B88]">
                          {currentRecord.morosidadPercent}%
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Mes Anterior
                        </span>
                        <span className="text-2xl font-extrabold text-slate-600">
                          {currentRecord.previousMorosidadPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      {renderMorosidadSvgChart('h-32')}
                    </div>
                  </div>

                  {currentRecord.morosidadNotes && (
                    <p className="text-xs text-slate-600 mt-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <strong>Nota:</strong> {currentRecord.morosidadNotes}
                    </p>
                  )}
                </section>
              </div>

              {/* 5. USO DE ESPACIOS COMUNES */}
              <section className="page-break-inside-avoid">
                <h2 className="text-lg font-extrabold text-[#236B88] border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#539EB0]" />
                  5. Frecuencia y Uso de Espacios Comunes ({FULL_MONTHS[selectedMonth]})
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-slate-50/70 p-5 rounded-2xl border border-slate-200">
                  <div className="md:col-span-5">{renderCommonAreasDonutSvg()}</div>

                  <div className="md:col-span-7 space-y-2">
                    {commonAreasAnalytics.enriched.map((area, idx) => (
                      <div
                        key={area.id}
                        className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          <span className="font-bold text-slate-800">{area.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-500">{area.uses} usos</span>
                          <span className="font-extrabold text-[#236B88] bg-[#539EB0]/15 px-2 py-0.5 rounded-md">
                            {area.percentage}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* 6. NORMATIVA A RECORDAR – LEY 21.442 */}
              <section className="page-break-inside-avoid">
                <h2 className="text-lg font-extrabold text-[#236B88] border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-[#539EB0]" />
                  6. Normativa a Recordar – Ley 21.442 de Copropiedad Inmobiliaria
                </h2>

                <div className="space-y-3">
                  {LEY_21442_TEMPLATES.filter((t) => currentRecord.selectedLaws.includes(t.id)).map(
                    (law) => (
                      <div
                        key={law.id}
                        className="p-4 rounded-2xl bg-[#236B88]/[0.04] border-l-4 border-[#236B88]"
                      >
                        <span className="text-xs font-extrabold text-[#236B88] uppercase tracking-wide">
                          {law.category} — {law.title}
                        </span>
                        <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                          “{law.text}”
                        </p>
                      </div>
                    )
                  )}

                  {currentRecord.customLawNote && (
                    <div className="p-4 rounded-2xl bg-amber-50/70 border-l-4 border-amber-500">
                      <span className="text-xs font-extrabold text-amber-800 uppercase tracking-wide">
                        Recordatorio Específico de la Comunidad
                      </span>
                      <p className="text-xs sm:text-sm text-slate-800 mt-1 leading-relaxed">
                        {currentRecord.customLawNote}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* 7. CALL TO ACTION: ¿TIENES ALGÚN REQUERIMIENTO? */}
              <section className="page-break-inside-avoid rounded-2xl bg-gradient-to-r from-[#236B88] to-[#539EB0] p-6 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                <div>
                  <h2 className="text-xl font-extrabold">¿Tienes algún requerimiento?</h2>
                  <p className="text-xs sm:text-sm text-teal-50/95 mt-1 max-w-xl">
                    Si necesitas realizar consultas sobre gastos comunes, mantenciones o sugerencias para{' '}
                    <strong>{currentCommunity.name}</strong>, escríbenos directamente al correo asignado de tu comunidad.
                  </p>
                  <p className="text-xs font-mono text-teal-100 mt-2">{currentCommunity.email}</p>
                </div>

                <a
                  href={mailtoHref}
                  className="inline-flex items-center justify-center gap-2 bg-white text-[#236B88] hover:bg-teal-50 font-bold text-sm px-5 py-3.5 rounded-xl shadow-lg transition shrink-0"
                >
                  <Mail className="w-4 h-4" />
                  <span>Enviar Correo a Administración</span>
                </a>
              </section>
            </div>

            {/* Pie de Página Corporativo */}
            <footer className="bg-slate-50 border-t border-slate-200 px-6 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#236B88]">
                ANDREÜ Asesoría y administración.
              </span>
              <span>
                Informe generado para {currentCommunity.name} • {FULL_MONTHS[selectedMonth]} {selectedYear}
              </span>
            </footer>
          </article>
        </div>
      )}

      {/* MODAL PARA ASIGNAR O MODIFICAR USUARIO */}
      {showUserModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-extrabold text-[#236B88]">
                  {editingUser ? 'Modificar Usuario y Permisos' : 'Asignar Nuevo Usuario al Portal'}
                </h3>
                <p className="text-xs text-slate-500">
                  Configura credenciales, rol operativo y comunidades residenciales habilitadas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    placeholder="Ej. María José Valdés"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Correo de Acceso *
                  </label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="usuario@andreuadmin.cl"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cargo / Función
                  </label>
                  <input
                    type="text"
                    value={userForm.position}
                    onChange={(e) => setUserForm({ ...userForm, position: e.target.value })}
                    placeholder="Ej. Administradora / Presidente Comité"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Contraseña *
                    </label>
                    <input
                      type="text"
                      required
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Estado</label>
                    <select
                      value={userForm.status}
                      onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                      className="w-full text-sm border border-slate-200 rounded-xl px-2.5 py-2 bg-white font-semibold"
                    >
                      <option value="active">Activo</option>
                      <option value="suspended">Suspendido</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Selección de Rol */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Perfil / Rol del Usuario
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.entries(ROLE_PRESETS).map(([roleKey, info]) => {
                    const selected = userForm.role === roleKey;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => handleUserRoleChange(roleKey)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selected
                            ? 'bg-[#236B88] text-white border-[#236B88] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#539EB0]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{info.shortLabel}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            selected ? 'text-teal-100' : 'text-slate-500'
                          }`}
                        >
                          {roleKey === 'super_admin'
                            ? 'Control total usuarios y edificios'
                            : roleKey === 'community_admin'
                            ? 'Edita informes de sus edificios'
                            : 'Visualiza e imprime informes'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Permisos Granulares */}
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <span className="block text-xs font-bold text-slate-700 mb-2">
                  Matriz de Permisos Granulares:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    { key: 'manageUsers', label: 'Crear, modificar y eliminar usuarios' },
                    { key: 'editMonthlyData', label: 'Ingresar novedades, multas y morosidad' },
                    { key: 'editMaintenance', label: 'Marcar cronograma anual mantenciones' },
                    { key: 'exportReports', label: 'Visualizar e imprimir informes PDF' }
                  ].map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(userForm.permissions[perm.key])}
                        onChange={(e) =>
                          setUserForm((prev) => ({
                            ...prev,
                            permissions: {
                              ...prev.permissions,
                              [perm.key]: e.target.checked
                            }
                          }))
                        }
                        className="rounded text-[#236B88] focus:ring-[#539EB0]"
                      />
                      <span className="font-medium text-slate-700">{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Asignación de Comunidades */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Comunidades Residenciales Asignadas
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#236B88] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={userForm.allCommunities || userForm.role === 'super_admin'}
                      disabled={userForm.role === 'super_admin'}
                      onChange={(e) =>
                        setUserForm((prev) => ({
                          ...prev,
                          allCommunities: e.target.checked
                        }))
                      }
                    />
                    <span>Acceso a todas las comunidades</span>
                  </label>
                </div>

                {!(userForm.allCommunities || userForm.role === 'super_admin') ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    {communities.map((comm) => {
                      const checked = userForm.assignedCommunities.includes(comm.id);
                      return (
                        <label
                          key={comm.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition ${
                            checked
                              ? 'bg-[#539EB0]/15 border-[#539EB0] font-bold text-[#236B88]'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFormCommunity(comm.id)}
                          />
                          <span className="truncate">{comm.name}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#539EB0]/10 border border-[#539EB0]/30 text-xs text-[#236B88] font-medium">
                    Este usuario tendrá acceso automático a todas las comunidades actuales y futuras de ANDREÜ.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-[#236B88] hover:bg-[#1b546b] text-white rounded-xl shadow transition"
                >
                  {editingUser ? 'Guardar Cambios' : 'Crear y Asignar Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN PARA ELIMINAR USUARIO */}
      {userToDelete && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Eliminar Usuario</h3>
                <p className="text-xs text-slate-500">Esta acción revocará inmediatamente el acceso al portal.</p>
              </div>
            </div>

            <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              ¿Estás seguro de que deseas eliminar permanentemente a{' '}
              <strong>{userToDelete.name}</strong> ({userToDelete.email})?
            </p>

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteUser}
                className="px-4 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl transition"
              >
                Sí, Eliminar Usuario
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA AGREGAR O EDITAR COMUNIDAD */}
      {showCommunityModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#236B88]">
                {editingCommunity ? 'Editar Comunidad Residencial' : 'Nueva Comunidad Residencial'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCommunityModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCommunity} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre de la Comunidad / Edificio *
                </label>
                <input
                  type="text"
                  required
                  value={communityForm.name}
                  onChange={(e) => setCommunityForm({ ...communityForm, name: e.target.value })}
                  placeholder="Ej. Condominio Vista Cordillera"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Dirección</label>
                <input
                  type="text"
                  value={communityForm.address}
                  onChange={(e) => setCommunityForm({ ...communityForm, address: e.target.value })}
                  placeholder="Ej. Av. Apoquindo 4500, Las Condes"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total Unidades
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={communityForm.units}
                    onChange={(e) => setCommunityForm({ ...communityForm, units: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Correo Requerimientos *
                  </label>
                  <input
                    type="email"
                    required
                    value={communityForm.email}
                    onChange={(e) => setCommunityForm({ ...communityForm, email: e.target.value })}
                    placeholder="comunidad@andreuadmin.cl"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#539EB0]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCommunityModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-[#236B88] hover:bg-[#1b546b] text-white rounded-xl shadow transition"
                >
                  {editingCommunity ? 'Guardar Cambios' : 'Crear Comunidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AndreuDashboardContent />
    </AppErrorBoundary>
  );
}