function AccountSettingsSection({
  user,
  isProfileFormOpen,
  setIsProfileFormOpen,
  profileForm,
  setProfileForm,
  profileSaving,
  profileFeedback,
  handleOpenProfileForm,
  handleProfileSubmit,
  isPasswordFormOpen,
  setIsPasswordFormOpen,
  passwordForm,
  setPasswordForm,
  passwordSaving,
  passwordFeedback,
  handleOpenPasswordForm,
  handlePasswordSubmit,
}) {
  return (
    <section className="panel-card settings-section">
      <h3>Account Settings</h3>
      <p className="panel-subtitle">
        Click a button below to update your profile details or change your password.
      </p>

      <div className="settings-grid">
        <div className="settings-box">
          <div className="settings-box-header">
            <div>
              <h4>Profile Information</h4>
              <p className="settings-summary-text">
                {user?.name || "—"} • {user?.department || "No department set"}
              </p>
            </div>
            {!isProfileFormOpen && (
              <button
                type="button"
                className="btn-primary-sm"
                onClick={handleOpenProfileForm}
              >
                Edit Profile
              </button>
            )}
          </div>

          {profileFeedback && (
            <div className={`feedback-banner ${profileFeedback.type}`}>
              {profileFeedback.text}
            </div>
          )}

          {isProfileFormOpen && (
            <form className="settings-inline-form" onSubmit={handleProfileSubmit}>
              <div className="form-field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="profile-department">Department</label>
                <input
                  id="profile-department"
                  type="text"
                  placeholder="e.g. Computer Science"
                  value={profileForm.department}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      department: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="form-actions-row">
                <button
                  type="submit"
                  className="btn-primary-sm"
                  disabled={profileSaving}
                >
                  {profileSaving ? "Saving..." : "Save Profile"}
                </button>
                <button
                  type="button"
                  className="btn-secondary-sm"
                  onClick={() => setIsProfileFormOpen(false)}
                  disabled={profileSaving}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="settings-box">
          <div className="settings-box-header">
            <div>
              <h4>Account Password</h4>
              <p className="settings-summary-text">
                Keep your university account secure with a strong password.
              </p>
            </div>
            {!isPasswordFormOpen && (
              <button
                type="button"
                className="btn-primary-sm"
                onClick={handleOpenPasswordForm}
              >
                Change Password
              </button>
            )}
          </div>

          {passwordFeedback && (
            <div className={`feedback-banner ${passwordFeedback.type}`}>
              {passwordFeedback.text}
            </div>
          )}

          {isPasswordFormOpen && (
            <form className="settings-inline-form" onSubmit={handlePasswordSubmit}>
              <div className="form-field">
                <label htmlFor="current-password">Current Password</label>
                <input
                  id="current-password"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="new-password">New Password</label>
                <input
                  id="new-password"
                  type="password"
                  placeholder="At least 6 characters"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <input
                  id="confirm-password"
                  type="password"
                  placeholder="Re-enter new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="form-actions-row">
                <button
                  type="submit"
                  className="btn-primary-sm"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Updating..." : "Update Password"}
                </button>
                <button
                  type="button"
                  className="btn-secondary-sm"
                  onClick={() => setIsPasswordFormOpen(false)}
                  disabled={passwordSaving}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default AccountSettingsSection;