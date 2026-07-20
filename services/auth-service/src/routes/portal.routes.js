function dashboard(user) {
  return {
    status: 200,
    body: {
      message: `Welcome to the ERP dashboard, ${user.name}`,
      role: user.role,
    },
  };
}

function adminArea(user) {
  return {
    status: 200,
    body: { message: 'Admin-only ERP area', role: user.role },
  };
}

module.exports = { adminArea, dashboard };
