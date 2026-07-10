import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null)
  const [token, setToken]   = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchFreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/api/auth/me')
      const updatedUser = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        photoUrl: data.photoUrl,
        employeeId: data.employeeId,
        department: data.department,
        designation: data.designation
      }
      localStorage.setItem('rms_user', JSON.stringify(updatedUser))
      setUser(updatedUser)
    } catch (err) {
      console.error('Failed to refresh user profile in context', err)
    }
  }, [])

  // Restore session on mount & load fresh data
  useEffect(() => {
    const storedToken = localStorage.getItem('rms_token')
    const storedUser  = localStorage.getItem('rms_user')
    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(JSON.parse(storedUser))
      // Fetch fresh details from backend asynchronously
      api.get('/api/auth/me')
        .then(({ data }) => {
          const fresh = {
            id: data.id, name: data.name, email: data.email, role: data.role,
            photoUrl: data.photoUrl, employeeId: data.employeeId,
            department: data.department, designation: data.designation
          }
          localStorage.setItem('rms_user', JSON.stringify(fresh))
          setUser(fresh)
        })
        .catch(err => console.error(err))
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('rms_token', data.token)
    const initialUser = {
      id: data.userId, name: data.name, email: data.email, role: data.role,
      photoUrl: data.photoUrl, employeeId: data.employeeId,
      department: data.department, designation: data.designation
    }
    localStorage.setItem('rms_user', JSON.stringify(initialUser))
    setToken(data.token)
    setUser(initialUser)
    return data
  }, [])

  const register = useCallback(async (name, email, password, role) => {
    const { data } = await api.post('/api/auth/register', { name, email, password, role })
    localStorage.setItem('rms_token', data.token)
    const initialUser = {
      id: data.userId, name: data.name, email: data.email, role: data.role,
      photoUrl: data.photoUrl, employeeId: data.employeeId,
      department: data.department, designation: data.designation
    }
    localStorage.setItem('rms_user', JSON.stringify(initialUser))
    setToken(data.token)
    setUser(initialUser)
    return data
  }, [])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    await api.post('/api/auth/change-password', { currentPassword, newPassword })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('rms_token')
    localStorage.removeItem('rms_user')
    setToken(null)
    setUser(null)
  }, [])

  const isAuthenticated = !!token && !!user

  const hasRole = useCallback((...roles) => {
    return user && roles.includes(user.role)
  }, [user])

  return (
    <AuthContext.Provider value={{
      user, token, loading, login, register, changePassword, logout, isAuthenticated, hasRole, fetchFreshUser
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export default AuthContext
