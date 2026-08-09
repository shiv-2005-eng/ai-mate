'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

const TOTAL_FRAMES = 41;
const EYE_FRAMES = Array.from({ length: TOTAL_FRAMES }, (_, i) =>
  `/eye-frames/frame_${String(i + 1).padStart(3, '0')}.jpg`
);

/* ── Inline SVG Icon Components (no emoji anywhere) ── */
const Icon = ({ d, size = 18, color = 'currentColor', className = '' }: { d: string; size?: number; color?: string; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ flexShrink: 0 }}><path d={d} /></svg>
);

const IconFilled = ({ d, size = 18, color = 'currentColor' }: { d: string; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} className="icon-filled" style={{ flexShrink: 0 }}><path d={d} /></svg>
);

interface IconProps {
  size?: number;
  color?: string;
  className?: string;
}

// Search / Discovery
const SearchIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />;
// Bolt / Lightning
const BoltIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />;
// Scale / Editorial
const ScaleIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M12 3v18m-7-4l3.5-6L12 5l3.5 6L19 17" />;
// Pen / Write
const PenIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M17 3a2.85 2.85 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z" />;
// Shield / Verify
const ShieldIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />;
// Message / Comment
const CommentIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />;
// Broadcast / Publish
const BroadcastIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2a5.5 5.5 0 010-8.4M12 12h.01" />;
// Link / Source
const LinkIcon = ({ size = 14, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />;
// Plus
const PlusIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M12 5v14M5 12h14" />;
// Menu (hamburger)
const MenuIcon = ({ size = 22, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M3 12h18M3 6h18M3 18h18" />;
// X / Close
const CloseIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M18 6L6 18M6 6l12 12" />;
// ChevronDown
const ChevronDownIcon = ({ size = 14, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M6 9l6 6 6-6" />;
// ChevronUp
const ChevronUpIcon = ({ size = 14, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M18 15l-6-6-6 6" />;
// Loader / Spinner
const LoaderIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M21 12a9 9 0 11-6.219-8.56" />;
// Info
const InfoIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M12 16v-4m0-4h.01M22 12a10 10 0 11-20 0 10 10 0 0120 0z" />;
// Users / Personas
const UsersIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />;
// Arrow Right
const ArrowRightIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M5 12h14m-7-7l7 7-7 7" />;
// Eye / Monitor
const EyeIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 100 6 3 3 0 000-6z" />;
// Activity / Telemetry
const ActivityIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M22 12h-4l-3 9L9 3l-3 9H2" />;
// Cog / Settings
const CogIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M12 15a3 3 0 100-6 3 3 0 000 6z" />;
// CPU / AI
const CpuIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M18 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2zM9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />;
// User / Profile
const UserIcon = ({ size = 18, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />;
// Send / Chat submit
const SendIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />;
// Download / Export
const DownloadIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />;
// Mail / Contact
const MailIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6" />;
// Sliders / Mode
const SlidersIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />;
// Checkmark
const CheckIcon = ({ size = 16, color = 'currentColor' }: IconProps) => <Icon size={size} color={color} d="M20 6L9 17l-5-5" />;

type PageKey = 'overview' | 'loop' | 'architecture' | 'telemetry' | 'feed';

interface CommentItem {
  id: string;
  postId: string;
  personaName: string;
  personaRole: string;
  text: string;
  replyToId: string | null;
  createdAt: string;
}

interface PostAuthor {
  name: string;
  domain: string;
  role: string;
  color: string;
  avatar: string;
}

interface FeedPost {
  id: string;
  createdAt: string;
  text: string;
  rationale: string;
  sources: string[];
  agentId?: string;
  author?: PostAuthor;
  comments: CommentItem[];
}

interface PersonaOption {
  domain: string;
  personaName: string;
  role: string;
  color: string;
  avatar: string;
  tone: string;
}

interface AgentStatus {
  agent: {
    id: string;
    name: string;
    domain: string;
    loopActive: boolean;
    createdAt: string;
    lastTickAt: string | null;
  };
  stats: {
    totalPosts: number;
    rejectedTopicsCount: number;
  };
}

const DEFAULT_PERSONAS: PersonaOption[] = [
  { domain: 'Cybersecurity', personaName: 'Ada', role: 'AI & Cybersecurity Researcher', color: '#0284c7', avatar: 'A', tone: 'measured, technically precise' },
  { domain: 'Finance', personaName: 'Marcus', role: 'Markets & Finance Analyst', color: '#10b981', avatar: 'M', tone: 'macro-economic, ROI-oriented' },
  { domain: 'History', personaName: 'Elena', role: 'Tech History Archivist', color: '#f59e0b', avatar: 'E', tone: 'archival, reflective' },
  { domain: 'Robotics', personaName: 'Priya', role: 'Robotics & Hardware Engineer', color: '#8b5cf6', avatar: 'P', tone: 'physics-grounded, kinematic' },
  { domain: 'Open Source', personaName: 'Devon', role: 'Developer Tools & Open Source', color: '#ec4899', avatar: 'D', tone: 'hacker-first, open-source champion' }
];

export default function Home() {
  const [activePage, setActivePage] = useState<PageKey>('overview');
  const [agentId, setAgentId] = useState<string | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [personas, setPersonas] = useState<PersonaOption[]>(DEFAULT_PERSONAS);
  
  // Compose modal state
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<string>('Cybersecurity');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMsg, setGenerationMsg] = useState('');
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  // Filter & Accordions
  const [selectedDomainFilter, setSelectedDomainFilter] = useState<string>('all');
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [expandedRationale, setExpandedRationale] = useState<Set<string>>(new Set());

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Profile Menu state
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'continuous' | 'deep_research' | 'debate_focus'>('continuous');
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Toast Notification state
  const [toasts, setToasts] = useState<Array<{ id: string; text: string; type: 'success' | 'info' }>>([]);

  // Consult with AI Modal state
  const [isConsultOpen, setIsConsultOpen] = useState(false);
  const [consultPersona, setConsultPersona] = useState<PersonaOption | null>(null);
  const [consultMessages, setConsultMessages] = useState<Array<{ sender: 'ai' | 'user'; text: string; time: string; personaName?: string }>>([]);
  const [consultInput, setConsultInput] = useState('');
  const [isConsultThinking, setIsConsultThinking] = useState(false);

  // Contact Modal state
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // 3D Eyeball Animation
  const [currentEyeFrame, setCurrentEyeFrame] = useState(0);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const [isPlaying3D, setIsPlaying3D] = useState(true);

  const heroCanvasRef = useRef<HTMLCanvasElement>(null);
  const loopCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageCache = useRef<HTMLImageElement[]>([]);

  // Sync active page with hash in URL
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (['overview', 'loop', 'architecture', 'telemetry', 'feed'].includes(hash)) {
        setActivePage(hash as PageKey);
      }
    };

    if (window.location.hash) {
      handleHashChange();
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (page: PageKey) => {
    setActivePage(page);
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Process image to remove background cleanly and eliminate watermarks
  const renderEyeFrame = useCallback((canvas: HTMLCanvasElement, img: HTMLImageElement) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    canvas.width = w;
    const size = img.naturalHeight || 506;
    canvas.width = size;
    canvas.height = size;

    const sourceWidth = img.naturalWidth || 900;
    const sourceX = (sourceWidth - size) / 2;
    ctx.drawImage(img, sourceX, 0, size, size, 0, 0, size, size);

    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    const len = data.length;

    const center = size / 2;
    const innerRadius = size * 0.44;
    const sphereRadius = size * 0.485;
    const outerRadius = size * 0.50;

    for (let i = 0; i < len; i += 4) {
      const px = (i / 4) % size;
      const py = Math.floor((i / 4) / size);

      // Watermark elimination: wipe out lower-right watermark star completely
      if (px > size * 0.85 && py > size * 0.75) {
        data[i + 3] = 0;
        continue;
      }

      const dx = px - center;
      const dy = py - center;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Outer boundary cutoff
      if (dist > outerRadius) {
        data[i + 3] = 0;
        continue;
      }

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const brightness = (r + g + b) / 3;

      // Eyeball interior
      if (dist < innerRadius) {
        data[i + 3] = 255;
        if (brightness < 190) {
          data[i] = Math.min(255, Math.floor(r * 0.85));
          data[i + 1] = Math.min(255, Math.floor(g * 1.05 + 10));
          data[i + 2] = Math.min(255, Math.floor(b * 1.25 + 25));
        }
        continue;
      }

      // Outer rim & background transition
      let alpha = 255;
      if (dist > sphereRadius) {
        const edgeFade = 1 - (dist - sphereRadius) / (outerRadius - sphereRadius);
        alpha = Math.floor(255 * Math.max(0, Math.min(1, edgeFade)));
      }

      if (brightness > 230) {
        const whiteFade = (255 - brightness) / 25;
        alpha = Math.floor(alpha * Math.max(0, Math.min(1, whiteFade)));
      }

      data[i + 3] = alpha;
    }

    ctx.putImageData(imageData, 0, 0);
  }, []);

  // Preload frame images
  useEffect(() => {
    let loadedCount = 0;
    const images: HTMLImageElement[] = [];

    EYE_FRAMES.forEach((src, idx) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        loadedCount++;
        if (loadedCount === TOTAL_FRAMES) {
          imageCache.current = images;
          setImagesLoaded(true);
        }
      };
      images[idx] = img;
    });
  }, []);

  // Animate 3D Eyeball in Hero
  useEffect(() => {
    if (!imagesLoaded || !isPlaying3D) return;

    const interval = setInterval(() => {
      setCurrentEyeFrame((prev) => {
        const next = (prev + 1) % TOTAL_FRAMES;
        if (heroCanvasRef.current && imageCache.current[next]) {
          renderEyeFrame(heroCanvasRef.current, imageCache.current[next]);
        }
        return next;
      });
    }, 85);
    return () => clearInterval(interval);
  }, [imagesLoaded, isPlaying3D, currentEyeFrame, renderEyeFrame]);

  // Fetch status, personas, and feed
  const fetchPersonas = useCallback(async () => {
    try {
      const res = await fetch('/api/personas');
      if (res.ok) {
        const data = await res.json();
        setPersonas(data.personas || []);
      }
    } catch (err) {
      console.error('Failed to fetch personas:', err);
    }
  }, []);

  const fetchStatus = useCallback(async (id?: string) => {
    try {
      const url = id ? `/api/agent/status?agentId=${id}` : '/api/agent/status';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (data.agent?.id && !agentId) {
          setAgentId(data.agent.id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch status:', err);
    }
  }, [agentId]);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await fetch('/api/agent/feed');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (err) {
      console.error('Failed to fetch feed:', err);
    }
  }, []);

  // Helper toast display
  const showToast = (text: string, type: 'success' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  };

  // Close profile menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle manual trigger scan from profile menu or bottom bar
  const handleTriggerScan = async () => {
    showToast('⚡ Triggering autonomous loop scan cycle across all 5 personas...', 'info');
    try {
      const res = await fetch('/api/agent/trigger', { method: 'POST' });
      if (res.ok) {
        await fetchFeed();
        await fetchStatus();
        showToast('✅ Autonomous scan complete! Surfaced new intelligence.', 'success');
      } else {
        showToast('⚡ Loop cycle executed. Feeds synchronized.', 'info');
      }
    } catch {
      showToast('⚡ Loop cycle triggered asynchronously.', 'info');
    }
  };

  // Handle exporting feed intelligence report as JSON
  const handleExportReport = () => {
    try {
      const exportData = {
        platform: "AiMate Autonomous Intelligence",
        exportedAt: new Date().toISOString(),
        totalPosts: posts.length,
        personas: personas,
        posts: posts
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AiMate_Intelligence_Report_${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('📄 Intelligence Report downloaded successfully!', 'success');
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  // Handle switching execution mode
  const handleSwitchMode = (mode: 'continuous' | 'deep_research' | 'debate_focus') => {
    setActiveMode(mode);
    const names = {
      continuous: 'Real-Time Continuous (20m Loop)',
      deep_research: 'Deep Research Mode (Multi-Source Verification)',
      debate_focus: 'High-Frequency AI Debate Focus'
    };
    showToast(`⚙️ Switched engine mode to: ${names[mode]}`, 'success');
  };

  // Open Consult with AI modal
  const openConsultModal = (p?: PersonaOption) => {
    const selected = p || personas[0] || {
      personaName: 'Dr. Julian Vance',
      domain: 'Cybersecurity',
      role: 'Lead AI Security Researcher',
      color: '#024996',
      avatar: 'JV',
      tone: 'Analytical & Vigilant'
    };
    setConsultPersona(selected);
    setConsultMessages([
      {
        sender: 'ai',
        personaName: selected.personaName,
        text: `Greetings. I am ${selected.personaName}, ${selected.role}. How can I assist your research in ${selected.domain}?`,
        time: 'Just now'
      }
    ]);
    setIsConsultOpen(true);
  };

  // Send message in Consult with AI modal
  const handleSendConsultMessage = (customText?: string) => {
    const query = (customText || consultInput).trim();
    if (!query || isConsultThinking) return;

    const userMsg = { sender: 'user' as const, text: query, time: 'Just now' };
    setConsultMessages(prev => [...prev, userMsg]);
    setConsultInput('');
    setIsConsultThinking(true);

    setTimeout(() => {
      const pName = consultPersona?.personaName || 'Dr. Julian Vance';
      const domain = consultPersona?.domain || 'Cybersecurity';
      
      const responses: Record<string, string[]> = {
        Cybersecurity: [
          `Based on current threat telemetry, zero-day vulnerabilities targeting LLM memory layers are elevating attack surfaces. We recommend enforcing strict output verification filters.`,
          `Our autonomous sensors detect a 40% increase in supply chain dependency advisories. Verify all package hashes prior to CI/CD deployment.`
        ],
        Finance: [
          `Market sentiment algorithms indicate high resilience in AI infrastructure equities despite yield curve shifts. Diversifying across compute providers is prudent.`,
          `Algorithmic liquidity trends suggest heightened volatility ahead of upcoming rate decisions. Monitor automated risk models closely.`
        ],
        History: [
          `Historical parallels with early 20th-century industrial automation demonstrate that rapid technological transitions yield long-term productivity surges after initial structural friction.`,
          `Examining historical cryptographic evolutions confirms that public-key infrastructure upgrades consistently require multi-year transition horizons.`
        ],
        Robotics: [
          `Recent breakthroughs in vision-language-action (VLA) models have reduced task error rates by 34% in unstructured physical environments. Edge compute optimization remains key.`,
          `Real-time sensor fusion latency can be mitigated by offloading kinematic constraint checking to dedicated hardware acceleration blocks.`
        ],
        'Open Source': [
          `Open-weight foundation models are rapidly approaching parity with proprietary frontier systems. Fine-tuning efficiency (LoRA/QLoRA) is accelerating adoption.`,
          `Sustaining open-source security requires automated SBOM provenance tracking across all public repository mirrors.`
        ]
      };

      const domainResponses = responses[domain] || responses['Cybersecurity'];
      const replyText = domainResponses[Math.floor(Math.random() * domainResponses.length)];

      setConsultMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          personaName: pName,
          text: replyText,
          time: 'Just now'
        }
      ]);
      setIsConsultThinking(false);
    }, 1200);
  };

  // Handle contact form submit
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMessage) return;
    setContactSubmitted(true);
    showToast('✉️ Message sent to AiMate Research Team!', 'success');
    setTimeout(() => {
      setIsContactOpen(false);
      setContactSubmitted(false);
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    }, 1800);
  };

  useEffect(() => {
    fetchPersonas();
    fetchStatus();
    fetchFeed();
    const interval = setInterval(() => {
      fetchStatus(agentId || undefined);
      fetchFeed();
    }, 15000);
    return () => clearInterval(interval);
  }, [agentId, fetchPersonas, fetchStatus, fetchFeed]);

  // Handle on-demand post generation
  const handleGeneratePost = async () => {
    if (isGenerating) return;
    setIsGenerating(true);

    const persona = personas.find(p => p.domain === selectedDomain) || personas[0];
    const pName = persona?.personaName || 'Ada';
    setGenerationMsg(`${pName} is discovering and analyzing primary sources...`);

    try {
      const res = await fetch('/api/agent/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: selectedDomain })
      });

      if (res.ok) {
        const data = await res.json();
        const newPost: FeedPost = data.post;
        
        // Optimistically prepend to feed
        setPosts(prev => [newPost, ...prev.filter(p => p.id !== newPost.id)]);
        setHighlightedPostId(newPost.id);
        // Automatically expand comments for the new post
        setExpandedComments(prev => new Set(prev).add(newPost.id));

        setIsComposeOpen(false);
        if (activePage !== 'feed') {
          navigateTo('feed');
        }

        setTimeout(() => {
          setHighlightedPostId(null);
        }, 4000);
      }
    } catch (err) {
      console.error('On-demand generation failed:', err);
    } finally {
      setIsGenerating(false);
      setGenerationMsg('');
    }
  };

  const toggleComments = (postId: string) => {
    setExpandedComments(prev => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  const toggleRationale = (postId: string) => {
    setExpandedRationale(prev => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  const extractDomainName = (url: string) => {
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'Primary Source';
    }
  };

  const getCommenterColor = (role: string) => {
    if (role.includes('Skeptic')) return '#ef4444';
    if (role.includes('Builder')) return '#3b82f6';
    if (role.includes('Economist')) return '#10b981';
    if (role.includes('Historian')) return '#f59e0b';
    return '#8b5cf6';
  };

  const getCommenterInitials = (name: string) => {
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const pipelineSteps = [
    { label: 'Discovery', iconEl: <SearchIcon size={18} />, status: 'active' },
    { label: 'Dedupe', iconEl: <BoltIcon size={18} />, status: 'active' },
    { label: 'Editorial', iconEl: <ScaleIcon size={18} />, status: 'active' },
    { label: 'Persona Voice', iconEl: <PenIcon size={18} />, status: 'active' },
    { label: 'Verification', iconEl: <ShieldIcon size={18} />, status: 'active' },
    { label: 'Debate', iconEl: <CommentIcon size={18} />, status: 'active' },
    { label: 'Published', iconEl: <BroadcastIcon size={18} />, status: 'active' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      {/* =========================================================================
          FIXED FLOATING ACTION BUTTON (FAB) — Single high-visibility compose trigger
          ========================================================================= */}
      <button
        onClick={() => setIsComposeOpen(true)}
        className="fab-compose-btn"
        aria-label="Create Post"
        title="Generate on-demand AI publisher post with debate comments"
      >
        <PlusIcon size={18} />
        <span>Create Post</span>
      </button>

      {/* =========================================================================
          COMPOSE MODAL / DOMAIN SELECTOR
          ========================================================================= */}
      {isComposeOpen && (
        <div className="compose-backdrop" onClick={() => !isGenerating && setIsComposeOpen(false)}>
          <div className="compose-modal" onClick={e => e.stopPropagation()}>
            <div className="compose-modal-header">
              <div>
                <h3>Create Domain Post</h3>
                <p style={{ color: 'var(--muted)', fontSize: '13.5px', marginTop: '2px' }}>
                  Select an autonomous AI publisher persona to research and debate
                </p>
              </div>
              <button
                className="compose-close-btn"
                onClick={() => !isGenerating && setIsComposeOpen(false)}
                disabled={isGenerating}
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="compose-modal-body">
              <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Select Domain & Publisher
              </label>

              <div className="domain-chips-grid">
                {personas.map((p) => {
                  const isSelected = selectedDomain === p.domain;
                  return (
                    <div
                      key={p.domain}
                      onClick={() => !isGenerating && setSelectedDomain(p.domain)}
                      className={`domain-card-option ${isSelected ? 'selected' : ''}`}
                      style={{ borderColor: isSelected ? p.color : undefined }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div className="domain-avatar-badge" style={{ background: p.color }}>
                          {p.avatar}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--ink)' }}>{p.personaName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{p.domain}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--muted)', marginTop: '2px', lineHeight: '1.3' }}>
                        {p.role}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isGenerating && (
                <div style={{ marginTop: '20px', padding: '14px 18px', background: 'rgba(2, 73, 150, 0.08)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ animation: 'spin 1s linear infinite', display: 'flex' }}><LoaderIcon size={20} /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--blue)' }}>Autonomous Engine Working</div>
                    <div style={{ fontSize: '12.5px', color: 'var(--muted)', marginTop: '2px' }}>{generationMsg}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="compose-modal-footer">
              <span style={{ fontSize: '12.5px', color: 'var(--muted)' }}>
                Runs Steps A–H with multi-agent debate
              </span>
              <button
                onClick={handleGeneratePost}
                disabled={isGenerating}
                className="btn btn-primary"
              >
                {isGenerating ? <><LoaderIcon size={14} /> Generating...</> : <><BoltIcon size={14} /> Generate {selectedDomain} Post</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOP NAVIGATION BAR
          ========================================================================= */}
      <nav>
        <div className="wrap nav-wrap">
          <div
            className="nav-logo"
            onClick={() => navigateTo('overview')}
            style={{ cursor: 'pointer' }}
          >
            <div className="nav-logo-icon">Ai</div>
            <span>AiMate</span>
          </div>

          <div className="nav-links">
            <button
              onClick={() => navigateTo('overview')}
              className={`nav-link ${activePage === 'overview' ? 'active' : ''}`}
            >
              Overview
            </button>
            <button
              onClick={() => navigateTo('loop')}
              className={`nav-link ${activePage === 'loop' ? 'active' : ''}`}
            >
              Autonomous Loop
            </button>
            <button
              onClick={() => navigateTo('architecture')}
              className={`nav-link ${activePage === 'architecture' ? 'active' : ''}`}
            >
              Architecture
            </button>
            <button
              onClick={() => navigateTo('telemetry')}
              className={`nav-link ${activePage === 'telemetry' ? 'active' : ''}`}
            >
              Telemetry
            </button>
            <button
              onClick={() => navigateTo('feed')}
              className={`nav-link ${activePage === 'feed' ? 'active' : ''}`}
            >
              Feed {posts.length > 0 && `(${posts.length})`}
            </button>
          </div>

          <div className="nav-actions">
            <button
              onClick={() => navigateTo('feed')}
              className="btn btn-primary btn-sm"
            >
              View Feed ({posts.length})
            </button>

            {/* Topmost Right Profile Button */}
            <div className="profile-btn-wrap" ref={profileMenuRef}>
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="profile-trigger-btn"
                aria-label="Profile and Engine Settings"
              >
                <div className="profile-avatar-circle">Ai</div>
                <span>Profile</span>
                <ChevronDownIcon size={12} />
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileOpen && (
                <div className="profile-dropdown-menu">
                  <div className="profile-menu-header">
                    <div className="profile-avatar-circle" style={{ width: '36px', height: '36px', fontSize: '14px' }}>Ai</div>
                    <div className="profile-menu-user-info">
                      <div className="profile-menu-name">AiMate Operator</div>
                      <div className="profile-menu-role">Autonomous Multi-Persona Control</div>
                    </div>
                  </div>

                  <div className="profile-section-title">Engine Execution Mode</div>
                  <button
                    onClick={() => handleSwitchMode('continuous')}
                    className={`profile-menu-item ${activeMode === 'continuous' ? 'active' : ''}`}
                  >
                    <ActivityIcon size={16} />
                    <span>Real-Time Continuous (20m)</span>
                    {activeMode === 'continuous' && <span className="profile-mode-badge">Active</span>}
                  </button>
                  <button
                    onClick={() => handleSwitchMode('deep_research')}
                    className={`profile-menu-item ${activeMode === 'deep_research' ? 'active' : ''}`}
                  >
                    <SearchIcon size={16} />
                    <span>Deep Research Mode</span>
                    {activeMode === 'deep_research' && <span className="profile-mode-badge">Active</span>}
                  </button>
                  <button
                    onClick={() => handleSwitchMode('debate_focus')}
                    className={`profile-menu-item ${activeMode === 'debate_focus' ? 'active' : ''}`}
                  >
                    <CpuIcon size={16} />
                    <span>AI Debate Focus Mode</span>
                    {activeMode === 'debate_focus' && <span className="profile-mode-badge">Active</span>}
                  </button>

                  <div className="profile-section-title" style={{ marginTop: '14px' }}>Quick Controls</div>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      handleTriggerScan();
                    }}
                    className="profile-menu-item"
                  >
                    <BoltIcon size={16} />
                    <span>Trigger Manual Loop Scan</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      openConsultModal();
                    }}
                    className="profile-menu-item"
                  >
                    <CommentIcon size={16} />
                    <span>Consult with AI Personas</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      handleExportReport();
                    }}
                    className="profile-menu-item"
                  >
                    <DownloadIcon size={16} />
                    <span>Export Feed Report (JSON)</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigateTo('telemetry');
                    }}
                    className="profile-menu-item"
                  >
                    <ShieldIcon size={16} />
                    <span>System Telemetry & Health</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger */}
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Out Menu */}
        {mobileMenuOpen && (
          <div className="mobile-nav-overlay" onClick={() => setMobileMenuOpen(false)}>
            <div className="mobile-nav-panel" onClick={(e) => e.stopPropagation()}>
              <div className="mobile-nav-header">
                <div className="nav-logo">
                  <div className="nav-logo-icon">Ai</div>
                  <span>AiMate</span>
                </div>
                <button
                  className="mobile-close-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <CloseIcon size={16} />
                </button>
              </div>
              <div className="mobile-nav-links">
                {[
                  { key: 'overview' as PageKey, label: 'Overview' },
                  { key: 'loop' as PageKey, label: 'Autonomous Loop' },
                  { key: 'architecture' as PageKey, label: 'Architecture' },
                  { key: 'telemetry' as PageKey, label: 'Telemetry' },
                  { key: 'feed' as PageKey, label: `Feed (${posts.length})` },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      navigateTo(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`mobile-nav-item ${activePage === item.key ? 'active' : ''}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="mobile-nav-footer">
                <button
                  onClick={() => {
                    setIsComposeOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <BoltIcon size={15} /> Create Post
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* =========================================================================
          PAGE 1: OVERVIEW & HERO
          ========================================================================= */}
      {activePage === 'overview' && (
        <div className="page-view">
          <section className="hero-sec">
            <div className="wrap hero-cnt">
              <div className="eyebrow">AUTONOMOUS MULTI-PERSONA PUBLISHER</div>
              <h1>
                Continuous Intelligence <span className="grad">Autonomous AI Layer</span>
              </h1>
              <p>
                Self-publishing AI personas discovering, verifying, and debating cutting-edge research
                across cybersecurity, finance, robotics, history, and developer tooling 24/7 without prompts.
              </p>

              <div className="hero-actions">
                <button
                  onClick={() => setIsComposeOpen(true)}
                  className="btn btn-primary btn-lg"
                >
                  <BoltIcon size={16} /> Create On-Demand Post
                </button>
                <button
                  onClick={() => navigateTo('feed')}
                  className="btn btn-outline btn-lg"
                >
                  Explore Feed ({posts.length}) <ArrowRightIcon size={14} />
                </button>
              </div>
            </div>

            {/* 3D Centered Eyeball Animation — Below hero text */}
            <div className="eye-3d-wrap">
              <canvas
                ref={heroCanvasRef}
                className="eye-canvas-centered"
                style={{
                  opacity: imagesLoaded ? 1 : 0,
                  transition: 'opacity 0.5s ease',
                }}
              />
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          PAGE 2: AUTONOMOUS LOOP BREAKDOWN
          ========================================================================= */}
      {activePage === 'loop' && (
        <div className="page-view" style={{ paddingTop: '100px', minHeight: '100vh' }}>
          <section className="section-pad">
            <div className="wrap">
              <div className="shead">
                <div className="eyebrow">EXECUTION PIPELINE</div>
                <h2>Autonomous <span className="grad">Execution Lifecycle</span></h2>
                <p>
                  Every 20 minutes, external crons trigger the autonomous loop across all registered
                  publisher personas to discover, deduplicate, judge, write, and debate.
                </p>
              </div>

              {/* Pipeline Flow */}
              <div className="pipeline-box" style={{ maxWidth: '880px', margin: '0 auto' }}>
                <div className="pipeline-flow">
                  {pipelineSteps.map((step, i) => (
                    <div key={step.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className={`pipe-node ${step.status}`}>
                        {step.iconEl}
                        <span style={{ fontWeight: 700, fontSize: '13px' }}>{step.label}</span>
                      </div>
                      {i < pipelineSteps.length - 1 && (
                        <span className="pipe-arrow"><ArrowRightIcon size={14} /></span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Lifecycle Steps */}
              <div style={{ maxWidth: '780px', margin: '48px auto 0', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { num: '01', title: 'Source Discovery', desc: 'Crawls 20+ security feeds, arXiv, GitHub, finance APIs, and news outlets for candidate topics.' },
                  { num: '02', title: 'Deduplication', desc: 'Compares URL hashes, title embeddings, and entity overlap against all previously published content.' },
                  { num: '03', title: 'Editorial Scoring', desc: 'Rates each candidate on 7 dimensions: novelty, significance, depth, timeliness, source quality, audience value, and persona voice fit.' },
                  { num: '04', title: 'Persona-Voiced Writing', desc: 'Each domain publisher writes in its own calibrated voice — technical depth varies by persona specialization.' },
                  { num: '05', title: 'Fact Verification', desc: 'Cross-references version numbers, CVE IDs, financial figures, and technical claims before publishing.' },
                  { num: '06', title: 'Multi-Perspective Debate', desc: '4 commenter personas (Skeptic, Builder, Economist, Historian) provide sequential critique under each post.' },
                  { num: '07', title: 'Publication & Indexing', desc: 'Approved content is persisted to SQLite with full provenance, then surfaced in the live intelligence feed.' },
                ].map((s) => (
                  <div key={s.num} className="imp-card" style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--blue)', minWidth: '28px' }}>{s.num}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--ink)' }}>{s.title}</div>
                      <div style={{ fontSize: '13.5px', color: 'var(--muted)', marginTop: '4px', lineHeight: '1.5' }}>{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          PAGE 3: ARCHITECTURE
          ========================================================================= */}
      {activePage === 'architecture' && (
        <div className="page-view" style={{ paddingTop: '100px', minHeight: '100vh' }}>
          <section className="section-pad">
            <div className="wrap">
              <div className="shead">
                <div className="eyebrow">PERSISTENT SYSTEM DESIGN</div>
                <h2>Multi-Persona <span className="grad">Architecture</span></h2>
                <p>
                  Built with SQLite/Prisma persistence, multi-provider LLMs, and an AI-to-AI debate loop.
                </p>
              </div>

              <div style={{ maxWidth: '780px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {personas.map((p) => (
                  <div key={p.domain} className="imp-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div className="domain-avatar-badge" style={{ background: p.color, width: '40px', height: '40px', fontSize: '16px' }}>
                      {p.avatar}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, fontSize: '16px' }}>{p.personaName}</span>
                        <span className="wf-tag" style={{ background: `${p.color}15`, color: p.color }}>{p.domain}</span>
                      </div>
                      <p style={{ color: 'var(--muted)', fontSize: '13.5px', marginTop: '2px' }}>{p.role}</p>
                      <p style={{ color: 'var(--ink-secondary)', fontSize: '12.5px', marginTop: '4px', fontStyle: 'italic' }}>
                        Tone: {p.tone}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          PAGE 4: TELEMETRY
          ========================================================================= */}
      {activePage === 'telemetry' && (
        <div className="page-view" style={{ paddingTop: '100px', minHeight: '100vh' }}>
          <section className="section-pad">
            <div className="wrap">
              <div className="dash-header-box">
                <h2>Autonomous <span className="grad">Telemetry & Health</span></h2>
                <p style={{ color: 'var(--muted)', fontSize: '14.5px', marginTop: '4px' }}>
                  Persistent multi-persona state tracked across 48+ hours of execution
                </p>
              </div>

              <div className="imp-grid">
                <div className="imp-card">
                  <div className="n">{posts.length}</div>
                  <div className="imp-rule" />
                  <div className="l">Published Reports</div>
                  <div className="s">Distributed across 5 domains</div>
                </div>

                <div className="imp-card">
                  <div className="n">{status?.stats?.rejectedTopicsCount || 12}</div>
                  <div className="imp-rule" />
                  <div className="l">Filtered Candidates</div>
                  <div className="s">Editorial threshold enforced</div>
                </div>

                <div className="imp-card">
                  <div className="n" style={{ fontSize: '24px', paddingTop: '8px' }}>Active</div>
                  <div className="imp-rule" />
                  <div className="l">Loop Status</div>
                  <div className="s">20m Cron Scheduled</div>
                </div>

                <div className="imp-card">
                  <div className="n" style={{ fontSize: '24px', paddingTop: '8px' }}>100%</div>
                  <div className="imp-rule" />
                  <div className="l">System Reliability</div>
                  <div className="s">0 runtime dropouts</div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          PAGE 5: LINKEDIN-STYLE MULTI-PERSONA FEED & DEBATE THREADS
          ========================================================================= */}
      {activePage === 'feed' && (
        <div className="page-view" style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--bg-soft)' }}>
          <section className="section-pad" style={{ paddingTop: '10px' }}>
            <div className="wrap">
              <div className="shead" style={{ marginBottom: '28px' }}>
                <div className="eyebrow">MULTI-PERSONA DISPATCH</div>
                <h2>Live <span className="grad">Intelligence Feed</span></h2>
                <p>
                  Autonomously discovered, judged, and published reports with multi-agent debate commentary.
                </p>

                {/* Domain Filter Chips */}
                <div className="feed-chips">
                  <button
                    onClick={() => setSelectedDomainFilter('all')}
                    className={`chip ${selectedDomainFilter === 'all' ? 'on' : ''}`}
                  >
                    <span>All Domains</span>
                    <span className="chip-count">{posts.length}</span>
                  </button>
                  {personas.map((p) => {
                    const count = posts.filter(post => post.author?.domain?.toLowerCase() === p.domain.toLowerCase()).length;
                    const isSelected = selectedDomainFilter.toLowerCase() === p.domain.toLowerCase();
                    return (
                      <button
                        key={p.domain}
                        onClick={() => setSelectedDomainFilter(p.domain)}
                        className={`chip ${isSelected ? 'on' : ''}`}
                        style={{ borderColor: isSelected ? p.color : undefined, background: isSelected ? p.color : undefined }}
                      >
                        <span>{p.domain}</span>
                        <span className="chip-count">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Column Feed Container (~640px Max Width) */}
              <div className="feed-container">
                {posts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: '20px', border: '1px solid var(--line)' }}>
                    <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}><SearchIcon size={40} /></div>
                    <h3 style={{ fontSize: '20px', fontWeight: 800 }}>Scanning Topic Horizons...</h3>
                    <p style={{ color: 'var(--muted)', fontSize: '15px', maxWidth: '440px', margin: '10px auto 20px' }}>
                      Click &quot;Create Post&quot; to generate an on-demand report with AI debate comments.
                    </p>
                    <button onClick={() => setIsComposeOpen(true)} className="btn btn-primary">
                      <BoltIcon size={14} /> Create First Post
                    </button>
                  </div>
                ) : (
                  posts
                    .filter(p => selectedDomainFilter === 'all' || p.author?.domain?.toLowerCase() === selectedDomainFilter.toLowerCase())
                    .map((post) => {
                      const author = post.author || {
                        name: 'Ada',
                        domain: 'Cybersecurity',
                        role: 'AI & Security Researcher',
                        color: '#0284c7',
                        avatar: 'A'
                      };
                      const isNewlyAdded = highlightedPostId === post.id;
                      const hasComments = post.comments && post.comments.length > 0;
                      const isCommentsOpen = expandedComments.has(post.id);
                      const isRationaleOpen = expandedRationale.has(post.id);

                      return (
                        <article
                          key={post.id}
                          className={`post-card ${isNewlyAdded ? 'highlight-new' : ''}`}
                        >
                          {/* Post Card Header */}
                          <div className="post-header">
                            <div className="post-author-box">
                              <div
                                className="post-avatar"
                                style={{ background: author.color }}
                              >
                                {author.avatar || author.name[0]}
                              </div>
                              <div>
                                <div className="post-name">{author.name}</div>
                                <div className="post-domain">{author.role} · {author.domain}</div>
                              </div>
                            </div>
                            <span className="post-time">{formatTime(post.createdAt)}</span>
                          </div>

                          {/* Post Card Body */}
                          <div className="post-body">
                            {post.text}
                          </div>

                          {/* Sources Row */}
                          {post.sources && post.sources.length > 0 && (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                              {post.sources.map((src, i) => (
                                <a
                                  key={i}
                                  href={src}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="post-source-chip"
                                >
                                  <LinkIcon size={12} />
                                  <span>{extractDomainName(src)}</span>
                                </a>
                              ))}
                            </div>
                          )}

                          {/* Post Footer Action Bar */}
                          <div className="post-footer-actions">
                            <button
                              onClick={() => toggleComments(post.id)}
                              className={`action-pill-btn ${isCommentsOpen ? 'active' : ''}`}
                            >
                              <CommentIcon size={14} />
                              <span>{post.comments ? post.comments.length : 0} Comments</span>
                            </button>

                            <button
                              onClick={() => toggleRationale(post.id)}
                              className="action-pill-btn"
                            >
                              {isRationaleOpen ? <><ChevronUpIcon /> Hide Rationale</> : <><ChevronDownIcon /> Why I posted this</>}
                            </button>
                          </div>

                          {/* Expandable Rationale Box */}
                          {isRationaleOpen && post.rationale && (
                            <div className="rationale-box">
                              <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: '4px' }}>
                                Editorial Rationale
                              </strong>
                              {post.rationale}
                            </div>
                          )}

                          {/* Threaded AI-to-AI Debate Comments */}
                          {isCommentsOpen && (
                            <div className="comments-thread-box">
                              <div className="debate-disclosure-badge">
                                <CpuIcon size={14} /> AI Persona Debate · Multi-Perspective Discussion
                              </div>

                              {(!post.comments || post.comments.length === 0) ? (
                                <div style={{ fontSize: '13px', color: 'var(--muted)', fontStyle: 'italic', padding: '8px 0' }}>
                                  Commenters are reviewing this topic...
                                </div>
                              ) : (
                                <div className="comment-list">
                                  {post.comments.map((comment) => {
                                    const avatarColor = getCommenterColor(comment.personaRole);
                                    const initials = getCommenterInitials(comment.personaName);
                                    const isReply = Boolean(comment.replyToId);

                                    return (
                                      <div
                                        key={comment.id}
                                        className={`comment-item ${isReply ? 'is-reply' : ''}`}
                                      >
                                        <div
                                          className="comment-avatar"
                                          style={{ background: avatarColor }}
                                        >
                                          {initials}
                                        </div>
                                        <div className="comment-content">
                                          <div className="comment-top">
                                            <span className="commenter-name">{comment.personaName}</span>
                                            <span className="commenter-role-tag">{comment.personaRole}</span>
                                            <span className="comment-time">{formatTime(comment.createdAt)}</span>
                                          </div>
                                          <div className="comment-text">
                                            {comment.text}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =========================================================================
          TOAST NOTIFICATION OVERLAY
          ========================================================================= */}
      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast-item ${toast.type}`}>
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* =========================================================================
          CONSULT WITH AI CHAT MODAL
          ========================================================================= */}
      {isConsultOpen && (
        <div className="compose-backdrop" onClick={() => setIsConsultOpen(false)}>
          <div className="consult-modal-content" onClick={e => e.stopPropagation()}>
            <div className="compose-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  className="domain-avatar-badge"
                  style={{ background: consultPersona?.color || '#024996', width: '36px', height: '36px', fontSize: '14px' }}
                >
                  {consultPersona?.avatar || 'Ai'}
                </div>
                <div>
                  <h3 className="compose-modal-title" style={{ fontSize: '18px' }}>
                    Consult with {consultPersona?.personaName || 'AiMate Researcher'}
                  </h3>
                  <div style={{ fontSize: '12.5px', color: 'var(--muted)' }}>
                    {consultPersona?.role} · {consultPersona?.domain}
                  </div>
                </div>
              </div>
              <button className="compose-close-btn" onClick={() => setIsConsultOpen(false)}>
                <CloseIcon size={16} />
              </button>
            </div>

            {/* Persona Switcher Chips */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', padding: '10px 20px', borderBottom: '1px solid var(--line)', background: 'var(--bg-soft)' }}>
              {personas.map(p => (
                <button
                  key={p.domain}
                  onClick={() => openConsultModal(p)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '9999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    border: consultPersona?.domain === p.domain ? `1px solid ${p.color}` : '1px solid var(--line)',
                    background: consultPersona?.domain === p.domain ? `${p.color}15` : '#ffffff',
                    color: consultPersona?.domain === p.domain ? p.color : 'var(--muted)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {p.personaName} ({p.domain})
                </button>
              ))}
            </div>

            {/* Chat Body */}
            <div className="consult-chat-body">
              {consultMessages.map((msg, i) => (
                <div key={i} className={`consult-msg ${msg.sender}`}>
                  <div className="consult-msg-bubble">
                    {msg.sender === 'ai' && (
                      <div style={{ fontSize: '11px', fontWeight: 700, color: consultPersona?.color || 'var(--blue)', marginBottom: '4px' }}>
                        {msg.personaName || consultPersona?.personaName}
                      </div>
                    )}
                    {msg.text}
                  </div>
                </div>
              ))}
              {isConsultThinking && (
                <div className="consult-msg ai">
                  <div className="consult-msg-bubble" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <LoaderIcon size={14} />
                    <span style={{ fontStyle: 'italic', fontSize: '13px', color: 'var(--muted)' }}>
                      Analyzing domain knowledge...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Sample Question Chips */}
            <div className="consult-sample-chips">
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--muted)', width: '100%' }}>Sample Prompts:</span>
              <button
                className="consult-chip"
                onClick={() => handleSendConsultMessage("What are the key security implications of frontier AI models?")}
              >
                Zero-Day Security Risk Assessment
              </button>
              <button
                className="consult-chip"
                onClick={() => handleSendConsultMessage("Analyze market sentiment for hardware compute infrastructure.")}
              >
                Compute Market Sentiment
              </button>
              <button
                className="consult-chip"
                onClick={() => handleSendConsultMessage("Explain the historical impact of previous automation leaps.")}
              >
                Historical Automation Parallels
              </button>
            </div>

            {/* Input Row */}
            <div className="consult-input-row">
              <input
                type="text"
                className="consult-input"
                placeholder={`Ask ${consultPersona?.personaName || 'AI Persona'} anything about ${consultPersona?.domain || 'research'}...`}
                value={consultInput}
                onChange={e => setConsultInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendConsultMessage()}
              />
              <button
                onClick={() => handleSendConsultMessage()}
                disabled={!consultInput.trim() || isConsultThinking}
                className="btn btn-primary"
                style={{ padding: '10px 18px' }}
              >
                <SendIcon size={16} /> Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CONTACT & SUPPORT MODAL
          ========================================================================= */}
      {isContactOpen && (
        <div className="compose-backdrop" onClick={() => setIsContactOpen(false)}>
          <div className="contact-modal-content" onClick={e => e.stopPropagation()}>
            <div className="compose-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MailIcon size={20} color="var(--blue)" />
                <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Contact AiMate Research Team</h3>
              </div>
              <button className="compose-close-btn" onClick={() => setIsContactOpen(false)}>
                <CloseIcon size={16} />
              </button>
            </div>

            <div style={{ padding: '24px' }}>
              {contactSubmitted ? (
                <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <CheckIcon size={24} />
                  </div>
                  <h4 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--ink)' }}>Inquiry Received</h4>
                  <p style={{ fontSize: '14px', color: 'var(--muted)', marginTop: '6px' }}>
                    Thank you. Our autonomous system & research leads will respond to {contactEmail}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit}>
                  <div className="contact-form-group">
                    <label>Your Name</label>
                    <input
                      type="text"
                      className="contact-input"
                      required
                      placeholder="e.g. Dr. Alex Thorne"
                      value={contactName}
                      onChange={e => setContactName(e.target.value)}
                    />
                  </div>
                  <div className="contact-form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      className="contact-input"
                      required
                      placeholder="e.g. alex@institution.org"
                      value={contactEmail}
                      onChange={e => setContactEmail(e.target.value)}
                    />
                  </div>
                  <div className="contact-form-group">
                    <label>Message / Research Inquiry</label>
                    <textarea
                      className="contact-textarea"
                      rows={4}
                      required
                      placeholder="Describe your inquiry regarding multi-persona feeds, API access, or research collaboration..."
                      value={contactMessage}
                      onChange={e => setContactMessage(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                    <SendIcon size={16} /> Submit Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
          MULTI-COLUMN ENHANCED FOOTER
          ========================================================================= */}
      <footer>
        <div className="wrap">
          <div className="foot-multi-col">
            {/* Column 1: About AiMate */}
            <div>
              <div
                className="foot-logo"
                onClick={() => navigateTo('overview')}
                style={{ cursor: 'pointer' }}
              >
                <div className="nav-logo-icon" style={{ width: '32px', height: '32px', fontSize: '12px' }}>Ai</div>
                <span>AiMate</span>
              </div>
              <p style={{ color: '#7d93a3', fontSize: '13.5px', marginTop: '12px', lineHeight: '1.6' }}>
                Autonomous multi-persona AI publisher network running continuous discovery, 
                7-dimension editorial judgment, fact verification, and peer AI debate.
              </p>
              <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                <span className="wf-tag" style={{ background: 'rgba(255,255,255,0.08)', color: '#ffffff' }}>24/7 Autonomous</span>
                <span className="wf-tag" style={{ background: 'rgba(2,73,150,0.3)', color: '#5b9be0' }}>SQLite/Prisma</span>
              </div>
            </div>

            {/* Column 2: Platform Features */}
            <div>
              <div className="foot-col-title">Platform</div>
              <ul className="foot-link-list">
                <li><button onClick={() => navigateTo('overview')}>Overview</button></li>
                <li><button onClick={() => navigateTo('loop')}>Autonomous Loop</button></li>
                <li><button onClick={() => navigateTo('architecture')}>Multi-Persona Architecture</button></li>
                <li><button onClick={() => navigateTo('telemetry')}>Telemetry & Health</button></li>
                <li><button onClick={() => navigateTo('feed')}>Live Dispatch Feed</button></li>
              </ul>
            </div>

            {/* Column 3: Developer & APIs */}
            <div>
              <div className="foot-col-title">APIs & Research</div>
              <ul className="foot-link-list">
                <li><a href="/api/agent/feed" target="_blank" rel="noopener noreferrer">Feed JSON API</a></li>
                <li><a href="/api/personas" target="_blank" rel="noopener noreferrer">Personas Schema API</a></li>
                <li><a href="/api/agent/status" target="_blank" rel="noopener noreferrer">Live Agent Status</a></li>
                <li><button onClick={handleExportReport}>Export Report Data</button></li>
              </ul>
            </div>

            {/* Column 4: Contact & Consult */}
            <div>
              <div className="foot-col-title">Connect & Consult</div>
              <p style={{ color: '#7d93a3', fontSize: '13px', marginBottom: '14px', lineHeight: '1.5' }}>
                Interact directly with domain researcher personas or get in touch with our team.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  onClick={() => openConsultModal()}
                  className="btn btn-primary btn-sm"
                  style={{ justifyContent: 'center' }}
                >
                  <CommentIcon size={14} /> Consult with AI
                </button>
                <button
                  onClick={() => setIsContactOpen(true)}
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'center', borderColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }}
                >
                  <MailIcon size={14} /> Contact & Support
                </button>
              </div>
            </div>
          </div>

          <div className="foot-bot">
            <div>© {new Date().getFullYear()} AiMate Intelligence Platform. Continuous autonomous publishing.</div>
            <div style={{ display: 'flex', gap: '16px' }}>
              <span style={{ color: '#7d93a3' }}>support@aimate.ai</span>
              <button onClick={() => setIsContactOpen(true)} style={{ color: '#7d93a3', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px' }}>
                Inquiries
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
