import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserPlus, Edit, Lock, Unlock, Shield, Users, Download, Upload, ChevronsUpDown, Check, RefreshCw } from 'lucide-react';
import { Eye, EyeOff } from "lucide-react";
import { getUsers, addUser, updateUser, LockStatus, ChangeStatus } from '@/api/usersApi';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { getBranches } from '@/api/branchApi';
import { getCompanies } from '@/api/companyApi';
import { getRoles } from '@/api/rolesApi';
import { getDepartments } from '@/api/departmentApi';
import { toast } from '../ui/use-toast';

interface User {
  user_id: number;
  user_name: string;
  email: string;
  full_name: string;
  password: string;
  dep_id: number,
  dep_name: string,
  branch_id: number,
  branch_name: string,
  role_id: number,
  role_name: string,
  status: string,
 
  creation_date: Date,
 
  updated_date: Date,
  mfaEnabled: boolean
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch users list
  const loadusers = async () => {
    setIsLoading(true);
    try {
      const res = await getUsers();
      setUsers(res.data || res);
    } catch (error) {
      console.error("Error loading users", error);
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh users with loading state
  const refreshUsers = async () => {
    setIsRefreshing(true);
    try {
      const res = await getUsers();
      setUsers(res.data || res);
      toast({
        title: "Refreshed",
        description: "User list has been updated",
      });
    } catch (error) {
      console.error("Error refreshing users", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadusers();
  }, []);

  const handleAddUser = () => {
    setEditUser(null);
    setShowForm(true);
  };

  const handleEdituser = (user: User) => {
    setEditUser(user);
    setShowForm(true);
  };

  const handleSaveUser = async (data: Omit<User, "user">) => {
    try {
      if (editUser) {
        await updateUser(
          editUser.user_id,
          data.full_name,
          data.user_name,
          data.email,
          data.password,
          data.dep_id,
          data.branch_id,
          data.role_id,
          data.status
        );
        toast({ 
          title: "Updated", 
          description: "User updated successfully" 
        });
         loadusers();
      } else {
        await addUser(
          data.full_name,
          data.user_name,
          data.email,
          data.password,
          data.dep_id,
          data.branch_id,
          data.role_id
        );
        toast({ 
          title: "Created", 
          description: "User created successfully! Refreshing list..." 
        });
      }
      
      // Close form immediately
      setShowForm(false);
      loadusers();
      
      // Auto-refresh after a short delay
      setTimeout(() => {
        loadusers();
      }, 500);
      
    } catch (error) {
      console.error("Error saving User", error);
      toast({ 
        title: "Error", 
        description: "Failed to save User", 
        variant: "destructive" 
      });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.user_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || user.status.toLowerCase() === filterStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleUserStatusToggle = async (userId: number) => {
    try {
      const u = users.find((x) => x.user_id === userId);
      if (!u) return;

      const newStatus = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      const currentUserId = 1;

      await ChangeStatus(userId, newStatus, currentUserId);

      // Update UI immediately
      setUsers((prev) =>
        prev.map((x) =>
          x.user_id === userId ? { ...x, status: newStatus } : x
        )
      );

      toast({
        title: "Success",
        description: `User status changed to ${newStatus}`,
      });
    } catch (err) {
      console.error("Error changing user status", err);
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive",
      });
    }
  };

  const handleUserLock = async (userId: number) => {
    try {
      const u = users.find((x) => x.user_id === userId);
      if (!u) return;
      
      const newStatus = u.status === "LOCKED" ? "ACTIVE" : "LOCKED";
      const currentUserId = 1;

      await LockStatus(userId, newStatus, currentUserId);

      // Update UI immediately
      setUsers((prev) =>
        prev.map((x) =>
          x.user_id === userId ? { ...x, status: newStatus } : x
        )
      );

      toast({
        title: "Success",
        description: `User ${newStatus === "LOCKED" ? "locked" : "unlocked"} successfully`,
      });
    } catch (err) {
      console.error("Error changing user lock status", err);
      toast({
        title: "Error",
        description: "Failed to update user lock status",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'ACTIVE': return 'bg-green-200 text-green-800';
      case 'INACTIVE': return 'bg-gray-300 text-gray-800';
      case 'LOCKED': return 'bg-red-200 text-red-800';
      default: return 'bg-gray-300 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">User Management</h2>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={refreshUsers}
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="outline" size="sm">
            <Upload className="w-4 h-4 mr-2" />
            Import Users
          </Button>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export Users
          </Button>
          <Button onClick={handleAddUser}>
            <UserPlus className="w-4 h-4 mr-2" />
            Add User
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Users ({filteredUsers.length})
              {isLoading && (
                <span className="text-sm text-gray-500 ml-2">Loading...</span>
              )}
            </CardTitle>
            <div className="flex gap-2">
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="locked">Locked</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400" />
                <p className="text-gray-500">Loading users...</p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Creation Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No users found. {searchTerm && 'Try a different search term.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{user.full_name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                          <div className="text-xs text-gray-400">@{user.user_name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="text-sm">{user.dep_name}</div>
                          <div className="text-xs text-gray-500">{user.branch_name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
  <div className="flex flex-wrap gap-1">
    <Badge
      key={user.role_id}
      variant="secondary"
      className="text-xs bg-gray-500 text-white"
    >
      {user.role_name}
    </Badge>
  </div>
</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(user.status)}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(user.creation_date).toLocaleString('en-PK',
                          {
                            timeZone: 'Asia/Karachi',
                            year: 'numeric',
                            month: 'short',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: true,
                          })}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleEdituser(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUserLock(user.user_id)}
                            title={user.status === 'LOCKED' ? 'Unlock User' : 'Lock User'}
                          >
                            {user.status === 'LOCKED' ?
                              <Unlock className="w-4 h-4" /> :
                              <Lock className="w-4 h-4" />
                            }
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUserStatusToggle(user.user_id)}
                            title="Toggle Active/Inactive"
                          >
                            <Shield className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {showForm && (
        <UserForm
          user={editUser}
          onClose={() => setShowForm(false)}
          onSave={handleSaveUser}
        />
      )}
    </div>
  );
};

const UserForm: React.FC<{
  user: User | null;
  onClose: () => void;
  onSave: (data: Omit<User, "user">) => void;
}> = ({ user, onClose, onSave }) => {
  const [user_name, setUserName] = useState(user?.user_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [full_name, setFullName] = useState(user?.full_name || "");
  const [password, setPassword] = useState("");
  const [branch_id, setBranchId] = useState<number>(user?.branch_id || 0);
  const [branches, setBranches] = useState([]);
  const [branchOpen, setBranchOpen] = useState(false);
  const [dep_id, setDepartmentId] = useState<number>(user?.dep_id || 0);
  const [departments, setDepartments] = useState([]);
  const [departmentOpen, setDepartmentOpen] = useState(false);
  const [role_id, setRoleId] = useState<number>(user?.role_id || 0);
  const [roles, setRoles] = useState([]);
  const [roleOpen, setRoleOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [branchData, departmentData, rolesData] = await Promise.all([
          getBranches(),
          getDepartments(),
          getRoles()
        ]);

        setBranches(branchData);
        setDepartments(departmentData);
        setRoles(rolesData);
      } catch (err) {
        console.error("Error loading data", err);
        toast({
          title: "Error",
          description: "Failed to load form data",
          variant: "destructive",
        });
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user_name || !full_name  || !role_id) {
      toast({
        title: "Validation Error",
        description: "Please fill all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (!user && !password) {
      toast({
        title: "Validation Error",
        description: "Password is required for new user.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        user_name,
        email,
        full_name,
        branch_id,
        dep_id:0,
        role_id,
      
       password: password || null,
        user_id: user ? user.user_id : 0,
        dep_name: '',
        branch_name: '',
        role_name: '',
        status: user?.status || 'ACTIVE',
        creation_date: undefined,
        updated_date: undefined,
        mfaEnabled: false
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg w-[900px] max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">
          {user ? "Edit User" : "Add User"}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username and Email */}
          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-700">User Name *</span>
              <Input
                value={user_name}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="User Name"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-700">Email *</span>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                type="email"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Full name and Password */}
          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-700">Full Name *</span>
              <Input
                value={full_name}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="flex flex-col flex-1">
              {!user ? (
  <>
    <span className="text-sm font-medium text-gray-700">Password *</span>

    <div className="relative">
      <Input
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter password"
        required
        disabled={isSubmitting}
        className="pr-10"
      />

      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        className="absolute inset-y-0 right-3 flex items-center text-gray-500"
      >
        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  </>
) : (
  <>
    <span className="text-sm font-medium text-gray-700">Password</span>

    <div className="relative">
      <Input
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Leave empty to keep current password"
        disabled={isSubmitting}
        className="pr-10"
      />

      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        className="absolute inset-y-0 right-3 flex items-center text-gray-500"
      >
        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>

    <span className="text-xs text-gray-500 mt-1">
      Leave empty to keep current password
    </span>
  </>
)}
            </div>
          </div>

          {/* Department and Branch */}
          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-700">Role *</span>
              <Popover open={roleOpen} onOpenChange={setRoleOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between"
                    disabled={isSubmitting}
                  >
                    {role_id
                      ? `${roles.find((r) => r.role_id === role_id)?.role_name}`
                      : "Select Role"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="max-h-[300px] overflow-auto">
                  <Command>
                    <CommandInput placeholder="Search roles..." className="text-black" />
                    <CommandEmpty>No role found.</CommandEmpty>
                    <CommandGroup>
                      {roles.map((r) => (
                        <CommandItem
                          key={r.role_id}
                          className="hover:bg-gray-100"
                          onSelect={() => {
                            setRoleId(r.role_id);
                            setRoleOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              role_id === r.role_id ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {r.role_name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-700">Branch *</span>
              <Popover open={branchOpen} onOpenChange={setBranchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between"
                    disabled={isSubmitting}
                  >
                    {branch_id
                      ? `${branches.find((br) => br.branch_id === branch_id)?.branch_name}`
                      : "Select Branch"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="max-h-[300px] overflow-auto">
                  <Command>
                    <CommandInput placeholder="Search branches..." className="text-black" />
                    <CommandEmpty>No branch found.</CommandEmpty>
                    <CommandGroup>
                      {branches.map((br) => (
                        <CommandItem
                          key={br.branch_id}
                          className="hover:bg-gray-100"
                          onSelect={() => {
                            setBranchId(br.branch_id);
                            setBranchOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              branch_id === br.branch_id ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {br.branch_name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Role */}
          <div className="flex space-x-4">
            
            <div className="flex flex-col flex-1">
              {/* Empty column for alignment */}
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-2 bg-gradient-to-r from-blue-500 to-blue-600"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  {user ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                'Save'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserManagement;