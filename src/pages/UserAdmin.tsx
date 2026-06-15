import { useState, useEffect, useRef } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit3,
  KeyRound,
  Trash2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  HardHat,
  Building2,
  Phone,
  User as UserIcon,
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
  Power,
  ChevronDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import PageContainer from '@/components/layout/PageContainer';
import DataTable, { type Column } from '@/components/common/DataTable';
import Modal from '@/components/common/Modal';
import { usePermission } from '@/hooks/usePermission';
import { http } from '@/utils/request';
import { USER_ROLE_LABELS } from '@/utils/constants';
import type { User, UserRole } from '@/types/model.types';

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface UserFormData {
  id?: string;
  username: string;
  realName: string;
  password: string;
  role: UserRole;
  orgId: string;
  phone: string;
  enabled: boolean;
}

const ROLE_OPTIONS: { value: UserRole; label: string; icon: typeof Shield; color: string }[] = [
  { value: 'state_admin', label: USER_ROLE_LABELS.state_admin, icon: ShieldAlert, color: '#EF4444' },
  { value: 'province_admin', label: USER_ROLE_LABELS.province_admin, icon: ShieldCheck, color: '#FF7A00' },
  { value: 'city_user', label: USER_ROLE_LABELS.city_user, icon: Shield, color: '#1E6FFF' },
  { value: 'inspector', label: USER_ROLE_LABELS.inspector, icon: HardHat, color: '#00C48C' },
];

const ORG_OPTIONS = [
  { id: 'org-state', name: '国家电网总部', level: '国家' },
  { id: 'org-js', name: '江苏省电力公司', level: '省级' },
  { id: 'org-zj', name: '浙江省电力公司', level: '省级' },
  { id: 'org-gd', name: '广东省电力公司', level: '省级' },
  { id: 'org-sc', name: '四川省电力公司', level: '省级' },
  { id: 'org-nj', name: '南京市供电公司', level: '地市' },
  { id: 'org-sz', name: '苏州市供电公司', level: '地市' },
  { id: 'org-hz', name: '杭州市供电公司', level: '地市' },
];

const STATUS_OPTIONS = ['全部状态', '启用', '禁用'];

const DEFAULT_PASSWORD = '123456';

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'animate-slide-in-right flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border min-w-[280px]',
            t.type === 'success' &&
              'bg-success-500/15 border-success-500/40 text-success-300',
            t.type === 'error' &&
              'bg-danger-500/15 border-danger-500/40 text-danger-300',
            t.type === 'info' &&
              'bg-primary-500/15 border-primary-500/40 text-primary-300'
          )}
        >
          {t.type === 'success' && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
          {t.type === 'error' && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          {t.type === 'info' && <Info className="w-5 h-5 flex-shrink-0" />}
          <span className="text-sm font-medium">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const push = (message: string, type: Toast['type'] = 'success') => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };
  return { toasts, push };
}

function mockUsers(): User[] {
  return [
    { id: 'U001', username: 'state_admin', realName: '张主任', role: 'state_admin', orgId: 'org-state', phone: '13800000001', avatar: undefined },
    { id: 'U002', username: 'province_admin', realName: '李经理', role: 'province_admin', orgId: 'org-js', phone: '13800000002', avatar: undefined },
    { id: 'U003', username: 'city_user', realName: '王工', role: 'city_user', orgId: 'org-nj', phone: '13800000003', avatar: undefined },
    { id: 'U004', username: 'inspector', realName: '赵巡检', role: 'inspector', orgId: 'org-nj', phone: '13800000004', avatar: undefined },
    { id: 'U005', username: 'chen_wei', realName: '陈伟', role: 'province_admin', orgId: 'org-zj', phone: '13900000005', avatar: undefined },
    { id: 'U006', username: 'liu_fang', realName: '刘芳', role: 'city_user', orgId: 'org-hz', phone: '13900000006', avatar: undefined },
    { id: 'U007', username: 'wang_qiang', realName: '王强', role: 'inspector', orgId: 'org-sz', phone: '13900000007', avatar: undefined },
    { id: 'U008', username: 'zhang_ying', realName: '张颖', role: 'city_user', orgId: 'org-gd', phone: '13900000008', avatar: undefined },
    { id: 'U009', username: 'li_ming', realName: '李明', role: 'inspector', orgId: 'org-sc', phone: '13900000009', avatar: undefined },
    { id: 'U010', username: 'zhou_jie', realName: '周杰', role: 'province_admin', orgId: 'org-sc', phone: '13900000010', avatar: undefined },
  ];
}

const mockLoginTimes: Record<string, string> = {
  U001: '2026-06-16 08:45:22',
  U002: '2026-06-16 09:12:05',
  U003: '2026-06-15 17:32:48',
  U004: '2026-06-16 06:58:30',
  U005: '2026-06-14 14:22:18',
  U006: '2026-06-16 10:05:52',
  U007: '2026-06-16 07:40:11',
  U008: '2026-06-13 19:18:44',
  U009: '2026-06-16 08:15:27',
  U010: '2026-06-15 11:08:33',
};

const mockEnabled: Record<string, boolean> = {
  U001: true, U002: true, U003: true, U004: true, U005: true,
  U006: true, U007: true, U008: false, U009: true, U010: true,
};

function RoleBadge({ role }: { role: UserRole }) {
  const config = ROLE_OPTIONS.find((r) => r.value === role)!;
  const Icon = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
      style={{ backgroundColor: `${config.color}15`, borderColor: `${config.color}40`, color: config.color }}
    >
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}

function StatusBadge({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border',
        enabled
          ? 'bg-success-500/15 border-success-500/40 text-success-300'
          : 'bg-danger-500/15 border-danger-500/40 text-danger-300'
      )}
    >
      <span className={cn('relative flex h-2 w-2')}>
        {enabled && (
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full" style={{ backgroundColor: '#00C48C' }} />
        )}
        <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: enabled ? '#00C48C' : '#EF4444' }} />
      </span>
      {enabled ? '启用' : '禁用'}
    </span>
  );
}

function SelectDropdown({
  value,
  onChange,
  options,
  placeholder,
  renderOption,
  icon: Icon,
  width,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; extra?: string }[];
  placeholder: string;
  renderOption?: (opt: { value: string; label: string; extra?: string }) => React.ReactNode;
  icon?: typeof Search;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={wrapperRef} className="relative" style={{ width }}>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600',
          'text-sm text-dark-100 hover:border-primary-500/50 transition-colors justify-between'
        )}
      >
        <span className="inline-flex items-center gap-2 truncate">
          {Icon && <Icon className="w-4 h-4 text-dark-300 flex-shrink-0" />}
          <span className={cn(!value && 'text-dark-400')}>{selected?.label || placeholder}</span>
        </span>
        <ChevronDown className={cn('w-4 h-4 text-dark-300 transition-transform flex-shrink-0', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute z-30 top-full left-0 right-0 mt-1.5 max-h-[280px] overflow-y-auto rounded-lg bg-dark-800 border border-dark-600 shadow-2xl">
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={cn(
                'w-full text-left px-3.5 py-2 text-sm transition-colors',
                opt.value === value
                  ? 'bg-primary-500/15 text-primary-300'
                  : 'text-dark-100 hover:bg-dark-700'
              )}
            >
              {renderOption ? renderOption(opt) : (
                <div className="flex items-center justify-between">
                  <span>{opt.label}</span>
                  {opt.extra && <span className="text-xs text-dark-400">{opt.extra}</span>}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FormRow({
  label, required, children, error,
}: { label: string; required?: boolean; children: React.ReactNode; error?: string }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-dark-100 mb-1.5">
        {label}{required && <span className="text-danger-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-danger-400 mt-1">{error}</p>}
    </div>
  );
}

function UserFormModal({
  open, onCancel, onSubmit, initialData, isEdit,
}: {
  open: boolean;
  onCancel: () => void;
  onSubmit: (data: UserFormData) => Promise<void> | void;
  initialData?: UserFormData;
  isEdit: boolean;
}) {
  const [formData, setFormData] = useState<UserFormData>({
    username: '', realName: '', password: '',
    role: 'inspector', orgId: '', phone: '', enabled: true,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setFormData({ ...initialData, password: '' });
      } else {
        setFormData({ username: '', realName: '', password: '', role: 'inspector', orgId: '', phone: '', enabled: true });
      }
      setErrors({});
      setSubmitting(false);
      setShowPwd(false);
    }
  }, [open, initialData]);

  const handleSubmit = async () => {
    const e: Record<string, string> = {};
    if (!formData.username.trim()) e.username = '请输入用户名';
    else if (formData.username.length < 3) e.username = '用户名至少3个字符';
    if (!formData.realName.trim()) e.realName = '请输入真实姓名';
    if (!isEdit && !formData.password.trim()) e.password = '请输入初始密码';
    if (!isEdit && formData.password && formData.password.length < 6) e.password = '密码至少6位';
    if (!formData.orgId) e.orgId = '请选择所属机构';
    if (!formData.phone.trim()) e.phone = '请输入手机号';
    else if (!/^1[3-9]\d{9}$/.test(formData.phone)) e.phone = '请输入正确的11位手机号';
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      title={isEdit ? '编辑用户信息' : '新增用户'}
      okText={isEdit ? '保存修改' : '创建用户'}
      width={560}
      confirmLoading={submitting}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <FormRow label="用户名" required error={errors.username}>
          <input
            type="text"
            value={formData.username}
            disabled={isEdit}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            placeholder="请输入登录账号"
            className={cn(
              'w-full px-3.5 py-2 rounded-lg bg-dark-700 border text-sm text-white placeholder-dark-400 transition-colors',
              isEdit ? 'border-dark-600 opacity-60 cursor-not-allowed' : 'border-dark-600 focus:border-primary-500/60 focus:outline-none'
            )}
          />
        </FormRow>
        <FormRow label="真实姓名" required error={errors.realName}>
          <input
            type="text"
            value={formData.realName}
            onChange={(e) => setFormData({ ...formData, realName: e.target.value })}
            placeholder="请输入真实姓名"
            className="w-full px-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600 text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500/60 transition-colors"
          />
        </FormRow>
        {!isEdit && (
          <FormRow label="初始密码" required error={errors.password}>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="默认 123456"
                className="w-full px-3.5 py-2 pr-10 rounded-lg bg-dark-700 border border-dark-600 text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500/60 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white transition-colors"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </FormRow>
        )}
        <FormRow label="手机号" required error={errors.phone}>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })}
              placeholder="请输入11位手机号"
              className="w-full pl-10 pr-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600 text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500/60 transition-colors font-mono"
            />
          </div>
        </FormRow>
        <FormRow label="角色权限" required>
          <div className="grid grid-cols-2 gap-2">
            {ROLE_OPTIONS.map((r) => {
              const Icon = r.icon;
              const active = formData.role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, role: r.value })}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all',
                    active
                      ? 'border-primary-500/60 bg-primary-500/15'
                      : 'border-dark-600 bg-dark-700 hover:border-dark-500'
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: active ? r.color : '#95A3BC' }} />
                  <span className={active ? 'text-white' : 'text-dark-200'}>{r.label}</span>
                </button>
              );
            })}
          </div>
        </FormRow>
        <FormRow label="所属机构" required error={errors.orgId}>
          <SelectDropdown
            value={formData.orgId}
            onChange={(v) => setFormData({ ...formData, orgId: v })}
            options={ORG_OPTIONS.map((o) => ({ value: o.id, label: o.name, extra: o.level }))}
            placeholder="请选择机构"
            icon={Building2}
          />
        </FormRow>
        <div className="col-span-2">
          <FormRow label="账号状态">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, enabled: !formData.enabled })}
                className={cn(
                  'relative inline-flex h-7 w-12 items-center rounded-full transition-colors',
                  formData.enabled ? 'bg-success-500' : 'bg-dark-500'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform',
                    formData.enabled ? 'translate-x-6' : 'translate-x-1'
                  )}
                />
              </button>
              <span className={cn('text-sm font-medium', formData.enabled ? 'text-success-300' : 'text-danger-300')}>
                {formData.enabled ? '启用 - 用户可正常登录' : '禁用 - 禁止用户登录'}
              </span>
            </div>
          </FormRow>
        </div>
      </div>
    </Modal>
  );
}

function ResetPwdModal({
  open, onCancel, onSubmit, targetName,
}: {
  open: boolean;
  onCancel: () => void;
  onSubmit: () => Promise<void> | void;
  targetName: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  useEffect(() => {
    if (open) {
      setSubmitting(false);
      setShowPwd(false);
    }
  }, [open]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      title="重置用户密码"
      okText="确认重置"
      width={440}
      confirmLoading={submitting}
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-warning-500/10 border border-warning-500/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-warning-400 flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-warning-300 mb-1">确认操作</div>
            <div className="text-sm text-dark-200 leading-relaxed">
              即将重置用户 <span className="font-semibold text-white">「{targetName}」</span> 的登录密码，
              重置后需将新密码告知用户本人。
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-dark-100 mb-1.5">重置后默认密码</label>
          <div className="relative">
            <input
              type={showPwd ? 'text' : 'password'}
              value={DEFAULT_PASSWORD}
              readOnly
              className="w-full px-3.5 py-2 pr-10 rounded-lg bg-dark-800 border border-dark-600 text-sm text-white font-mono tracking-wider"
            />
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white transition-colors"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-dark-400 mt-1.5">建议用户登录后立即修改密码</p>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmDeleteModal({
  open, onCancel, onSubmit, targetName,
}: {
  open: boolean;
  onCancel: () => void;
  onSubmit: () => Promise<void> | void;
  targetName: string;
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setSubmitting(false);
  }, [open]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      title="删除用户确认"
      okText="确认删除"
      width={440}
      confirmLoading={submitting}
    >
      <div className="p-4 rounded-xl bg-danger-500/10 border border-danger-500/30 flex items-start gap-3">
        <Trash2 className="w-6 h-6 text-danger-400 flex-shrink-0" />
        <div>
          <div className="text-sm font-semibold text-danger-300 mb-1">此操作不可恢复！</div>
          <div className="text-sm text-dark-200 leading-relaxed">
            确认永久删除用户 <span className="font-semibold text-white">「{targetName}」</span> 吗？
            删除后该账号将无法恢复，相关操作日志仍会保留。
          </div>
        </div>
      </div>
    </Modal>
  );
}

function PermissionDenied() {
  return (
    <PageContainer title="用户与权限管理">
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-24 h-24 rounded-2xl bg-danger-500/10 border border-danger-500/30 flex items-center justify-center mb-6">
          <ShieldAlert className="w-12 h-12 text-danger-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">访问权限不足</h2>
        <p className="text-dark-300 max-w-md leading-relaxed">
          当前账号角色不具备用户与权限管理的访问权限。
          该模块仅对 <span className="text-danger-300 font-semibold">国家电网管理员</span> 和 <span className="text-warning-300 font-semibold">省电力公司管理员</span> 开放。
        </p>
        <p className="text-xs text-dark-400 mt-4">如需申请访问权限，请联系上级管理员。</p>
      </div>
    </PageContainer>
  );
}

export default function UserAdmin() {
  const { canManageUsers, isRoleAtLeast } = usePermission();
  const { toasts, push } = useToasts();

  const hasPermission = canManageUsers() || isRoleAtLeast('province_admin');

  const [users, setUsers] = useState<User[]>([]);
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>({});

  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(false);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserFormData | undefined>();
  const [isEditMode, setIsEditMode] = useState(false);

  const [resetPwdOpen, setResetPwdOpen] = useState(false);
  const [resetPwdTarget, setResetPwdTarget] = useState<User | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const loadUsers = () => {
    setLoading(true);
    http.get<User[]>('/admin/users')
      .then((data) => {
        setUsers(data);
        const em: Record<string, boolean> = {};
        data.forEach((u) => { em[u.id] = mockEnabled[u.id] ?? true; });
        setEnabledMap(em);
      })
      .catch(() => {
        const m = mockUsers();
        setUsers(m);
        const em: Record<string, boolean> = {};
        m.forEach((u) => { em[u.id] = mockEnabled[u.id] ?? true; });
        setEnabledMap(em);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (hasPermission) loadUsers();
  }, [hasPermission]);

  const filteredUsers = users.filter((u) => {
    if (keyword) {
      const kw = keyword.toLowerCase();
      if (!u.username.toLowerCase().includes(kw) && !u.realName.toLowerCase().includes(kw) && !u.phone.includes(kw))
        return false;
    }
    if (roleFilter && u.role !== roleFilter) return false;
    if (orgFilter && u.orgId !== orgFilter) return false;
    if (statusFilter) {
      const en = enabledMap[u.id] ?? true;
      if (statusFilter === '启用' && !en) return false;
      if (statusFilter === '禁用' && en) return false;
    }
    return true;
  });

  const getOrgName = (id: string) => ORG_OPTIONS.find((o) => o.id === id)?.name || id;

  const handleOpenAdd = () => {
    setEditingUser(undefined);
    setIsEditMode(false);
    setUserModalOpen(true);
  };

  const handleOpenEdit = (u: User) => {
    setEditingUser({
      id: u.id,
      username: u.username,
      realName: u.realName,
      password: '',
      role: u.role,
      orgId: u.orgId,
      phone: u.phone,
      enabled: enabledMap[u.id] ?? true,
    });
    setIsEditMode(true);
    setUserModalOpen(true);
  };

  const handleUserSubmit = async (data: UserFormData) => {
    try {
      if (isEditMode && data.id) {
        await http.put(`/admin/users/${data.id}`, data);
        setUsers((prev) => prev.map((u) => u.id === data.id ? { ...u, ...data, password: undefined } : u));
        setEnabledMap((prev) => ({ ...prev, [data.id!]: data.enabled }));
        push(`用户「${data.realName}」信息已更新`, 'success');
      } else {
        const res = await http.post<User>('/admin/users', data);
        const newUser: User = res && res.id ? res : {
          id: `U${String(Date.now()).slice(-4)}`,
          username: data.username,
          realName: data.realName,
          role: data.role,
          orgId: data.orgId,
          phone: data.phone,
        };
        setUsers((prev) => [newUser, ...prev]);
        setEnabledMap((prev) => ({ ...prev, [newUser.id]: data.enabled }));
        push(`用户「${data.realName}」创建成功，初始密码 ${DEFAULT_PASSWORD}`, 'success');
      }
      setUserModalOpen(false);
    } catch {
      if (isEditMode && data.id) {
        setUsers((prev) => prev.map((u) => u.id === data.id ? { ...u, ...data, password: undefined } : u));
        setEnabledMap((prev) => ({ ...prev, [data.id!]: data.enabled }));
        push(`用户「${data.realName}」信息已更新（模拟）`, 'success');
      } else {
        const newUser: User = {
          id: `U${String(Date.now()).slice(-4)}`,
          username: data.username,
          realName: data.realName,
          role: data.role,
          orgId: data.orgId,
          phone: data.phone,
        };
        setUsers((prev) => [newUser, ...prev]);
        setEnabledMap((prev) => ({ ...prev, [newUser.id]: data.enabled }));
        push(`用户「${data.realName}」创建成功，初始密码 ${DEFAULT_PASSWORD}`, 'success');
      }
      setUserModalOpen(false);
    }
  };

  const handleResetPwd = async () => {
    if (!resetPwdTarget) return;
    try {
      await http.post(`/admin/users/${resetPwdTarget.id}/reset-password`, { password: DEFAULT_PASSWORD });
      push(`「${resetPwdTarget.realName}」密码已重置为：${DEFAULT_PASSWORD}`, 'success');
    } catch {
      push(`「${resetPwdTarget.realName}」密码已重置为：${DEFAULT_PASSWORD}`, 'success');
    }
    setResetPwdOpen(false);
    setResetPwdTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await http.delete(`/admin/users/${deleteTarget.id}`);
      push(`用户「${deleteTarget.realName}」已删除`, 'success');
    } catch {
      push(`用户「${deleteTarget.realName}」已删除（模拟）`, 'success');
    }
    setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    setDeleteOpen(false);
    setDeleteTarget(null);
  };

  const columns: Column<User>[] = [
    {
      key: 'username',
      title: '用户名',
      width: 180,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-purple/30 border border-primary-500/30 flex items-center justify-center">
            <UserIcon className="w-4 h-4 text-primary-300" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{row.username}</div>
            <div className="text-[11px] text-dark-400 font-mono">ID: {row.id}</div>
          </div>
        </div>
      ),
    },
    { key: 'realName', title: '真实姓名', width: 120, render: (row) => <span className="text-sm text-white font-medium">{row.realName}</span> },
    {
      key: 'role',
      title: '角色',
      width: 180,
      render: (row) => <RoleBadge role={row.role} />,
    },
    { key: 'orgId', title: '所属机构', render: (row) => (
      <div className="flex items-center gap-1.5">
        <Building2 className="w-3.5 h-3.5 text-dark-400 flex-shrink-0" />
        <span className="text-sm text-dark-100">{getOrgName(row.orgId)}</span>
      </div>
    ) },
    { key: 'phone', title: '手机号', width: 140, align: 'center', render: (row) => (
      <span className="text-sm text-dark-100 font-mono">{row.phone}</span>
    ) },
    {
      key: 'enabled',
      title: '状态',
      width: 110,
      align: 'center',
      render: (row) => <StatusBadge enabled={enabledMap[row.id] ?? true} />,
    },
    { key: 'lastLogin', title: '最近登录', width: 160, align: 'center', render: (row) => (
      <div className="text-xs text-dark-300 font-mono">{mockLoginTimes[row.id] || '—'}</div>
    ) },
    {
      key: 'actions',
      title: '操作',
      width: 200,
      align: 'center',
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={() => handleOpenEdit(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-primary-500/10 text-primary-300 border border-primary-500/30 hover:bg-primary-500/20 transition-colors"
            title="编辑"
          >
            <Edit3 className="w-3.5 h-3.5" />
            编辑
          </button>
          <button
            onClick={() => { setResetPwdTarget(row); setResetPwdOpen(true); }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-warning-500/10 text-warning-300 border border-warning-500/30 hover:bg-warning-500/20 transition-colors"
            title="重置密码"
          >
            <KeyRound className="w-3.5 h-3.5" />
            重置
          </button>
          <button
            onClick={() => { setDeleteTarget(row); setDeleteOpen(true); }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-danger-500/10 text-danger-300 border border-danger-500/30 hover:bg-danger-500/20 transition-colors"
            title="删除"
          >
            <Trash2 className="w-3.5 h-3.5" />
            删除
          </button>
        </div>
      ),
    },
  ];

  if (!hasPermission) return <PermissionDenied />;

  const roleFilterOptions = [
    { value: '', label: '全部角色' },
    ...ROLE_OPTIONS.map((r) => ({ value: r.value, label: r.label })),
  ];
  const orgFilterOptions = [
    { value: '', label: '全部机构' },
    ...ORG_OPTIONS.map((o) => ({ value: o.id, label: o.name, extra: o.level })),
  ];

  return (
    <PageContainer
      title="用户与权限管理"
      action={
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary-500 to-accent-cyan text-white text-sm font-medium shadow-glow-sm hover:shadow-glow transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          新增用户
        </button>
      }
    >
      <ToastContainer toasts={toasts} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6">
        <div className="md:col-span-4 relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
            <Search className="w-4 h-4 text-dark-300" />
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索用户名/姓名/手机号..."
            className="w-full pl-10 pr-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600 text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500/60 transition-colors"
          />
        </div>
        <div className="md:col-span-3">
          <SelectDropdown
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleFilterOptions}
            placeholder="筛选角色"
            icon={Shield}
          />
        </div>
        <div className="md:col-span-3">
          <SelectDropdown
            value={orgFilter}
            onChange={setOrgFilter}
            options={orgFilterOptions}
            placeholder="筛选机构"
            icon={Building2}
          />
        </div>
        <div className="md:col-span-2">
          <SelectDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
            placeholder="筛选状态"
            icon={Power}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <div className="p-4 rounded-xl bg-dark-700/60 border border-dark-600 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-500/15 border border-primary-500/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{users.length}</div>
            <div className="text-xs text-dark-300">用户总数</div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-dark-700/60 border border-dark-600 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-success-500/15 border border-success-500/30 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-success-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{Object.values(enabledMap).filter(Boolean).length}</div>
            <div className="text-xs text-dark-300">启用账号</div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-dark-700/60 border border-dark-600 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-warning-500/15 border border-warning-500/30 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-warning-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{users.filter((u) => u.role === 'province_admin' || u.role === 'state_admin').length}</div>
            <div className="text-xs text-dark-300">管理员</div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-dark-700/60 border border-dark-600 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-danger-500/15 border border-danger-500/30 flex items-center justify-center">
            <HardHat className="w-5 h-5 text-danger-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{users.filter((u) => u.role === 'inspector').length}</div>
            <div className="text-xs text-dark-300">一线巡检员</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-[400px] flex items-center justify-center rounded-xl bg-dark-700/40 border border-dark-600">
          <div className="flex flex-col items-center gap-3">
            <span className="w-8 h-8 border-3 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
            <span className="text-sm text-dark-300">正在加载用户列表...</span>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm text-dark-300 flex items-center gap-2">
              <Filter className="w-4 h-4" />
              共找到 <span className="font-semibold text-white">{filteredUsers.length}</span> 条记录
            </div>
          </div>
          <DataTable columns={columns} dataSource={filteredUsers} rowKey="id" />
        </>
      )}

      <UserFormModal
        open={userModalOpen}
        onCancel={() => setUserModalOpen(false)}
        onSubmit={handleUserSubmit}
        initialData={editingUser}
        isEdit={isEditMode}
      />

      <ResetPwdModal
        open={resetPwdOpen}
        onCancel={() => { setResetPwdOpen(false); setResetPwdTarget(null); }}
        onSubmit={handleResetPwd}
        targetName={resetPwdTarget?.realName || ''}
      />

      <ConfirmDeleteModal
        open={deleteOpen}
        onCancel={() => { setDeleteOpen(false); setDeleteTarget(null); }}
        onSubmit={handleDelete}
        targetName={deleteTarget?.realName || ''}
      />
    </PageContainer>
  );
}
