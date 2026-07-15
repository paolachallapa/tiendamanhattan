export default function UsuarioForm({ formData, setFormData, editandoUsuario, loading, onSubmit, onCancel }: any) {
  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-indigo-100 p-8 border border-white">
      <h2 className="text-xl font-black text-gray-900 mb-6">
        {editandoUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}
      </h2>
      <form onSubmit={onSubmit} className="space-y-4">
        <input className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200" placeholder="Nombre completo" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} required />
        <input type="email" className={`w-full rounded-2xl p-4 font-bold outline-none ${editandoUsuario ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-gray-100 text-gray-800 focus:ring-4 focus:ring-indigo-200'}`} placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} disabled={!!editandoUsuario} required />
        {!editandoUsuario && (
          <input type="password" className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200" placeholder="Contraseña" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
        )}
        <select className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200" value={formData.rol} onChange={e => setFormData({...formData, rol: e.target.value})}>
          <option value="responsable">Responsable</option>
          <option value="admin">Administrador</option>
          <option value="subadmin">SubAdministrador</option>
        </select>
        <button disabled={loading} className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
          {loading ? 'Procesando...' : (editandoUsuario ? 'Guardar Cambios' : 'Crear Usuario')}
        </button>
        {editandoUsuario && <button type="button" onClick={onCancel} className="w-full text-gray-400 font-bold text-sm py-2 hover:text-gray-600">Cancelar</button>}
      </form>
    </div>
  );
}