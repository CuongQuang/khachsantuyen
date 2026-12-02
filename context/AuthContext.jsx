import {createContext,useContext,useEffect,useState} from 'react';
import api from '../api';
const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{if(localStorage.getItem('qt_token'))api.get('/auth/me').then(r=>setUser(r.data)).catch(()=>localStorage.removeItem('qt_token')).finally(()=>setLoading(false));else setLoading(false);},[]);
 const login=async(email,password)=>{const {data}=await api.post('/auth/login',{email,password});localStorage.setItem('qt_token',data.token);setUser(data.user);return data.user;};
 const register=async(form)=>{const {data}=await api.post('/auth/register',form);localStorage.setItem('qt_token',data.token);setUser(data.user);return data.user;};
 const logout=()=>{localStorage.removeItem('qt_token');setUser(null);};
 return <AuthContext.Provider value={{user,loading,login,register,logout}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
