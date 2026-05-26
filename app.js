// ZeitTeiler App Logic
document.addEventListener('DOMContentLoaded', () => {
    // --- STATE ---
    let state = {
        groups: [],
        activeGroupId: null,
        // Temporary state for modals
        tempMembers: [],
        splitType: 'equal', // 'equal' or 'custom'
        pendingImportGroup: null
    };

    // --- DOM ELEMENTS ---
    const groupSelect = document.getElementById('groupSelect');
    const btnNewGroup = document.getElementById('btnNewGroup');
    const btnShareGroup = document.getElementById('btnShareGroup');
    const btnExport = document.getElementById('btnExport');
    const btnImport = document.getElementById('btnImport');
    const fileImportInput = document.getElementById('fileImportInput');
    const emptyState = document.getElementById('emptyState');
    const btnCreateFirstGroup = document.getElementById('btnCreateFirstGroup');
    const mainContent = document.getElementById('mainContent');
    
    // Stats & Lists
    const statTotalTime = document.getElementById('statTotalTime');
    const statMembersCount = document.getElementById('statMembersCount');
    const balanceList = document.getElementById('balanceList');
    const settlementsList = document.getElementById('settlementsList');
    const transactionsList = document.getElementById('transactionsList');
    const btnNewTransaction = document.getElementById('btnNewTransaction');
    
    // Modals
    const modalGroup = document.getElementById('modalGroup');
    const modalTransaction = document.getElementById('modalTransaction');
    const modalShare = document.getElementById('modalShare');
    const modalImportMerge = document.getElementById('modalImportMerge');
    
    // Forms
    const formGroup = document.getElementById('formGroup');
    const groupNameInput = document.getElementById('groupName');
    const editGroupIdInput = document.getElementById('editGroupId');
    const memberNameInput = document.getElementById('memberNameInput');
    const btnAddMember = document.getElementById('btnAddMember');
    const membersBadgeContainer = document.getElementById('membersBadgeContainer');
    
    const formTransaction = document.getElementById('formTransaction');
    const editTransactionIdInput = document.getElementById('editTransactionId');
    const txTitleInput = document.getElementById('txTitle');
    const txDateInput = document.getElementById('txDate');
    const txHoursInput = document.getElementById('txHours');
    const txMinutesInput = document.getElementById('txMinutes');
    const txProviderSelect = document.getElementById('txProvider');
    const splitTypeEqual = document.getElementById('splitTypeEqual');
    const splitTypeCustom = document.getElementById('splitTypeCustom');
    const splitMembersContainer = document.getElementById('splitMembersContainer');
    
    // Share & Import modal elements
    const shareLinkInput = document.getElementById('shareLinkInput');
    const btnCopyShareLink = document.getElementById('btnCopyShareLink');
    const importGroupNameText = document.getElementById('importGroupName');
    const importOptionNew = document.getElementById('importOptionNew');
    const importOptionMerge = document.getElementById('importOptionMerge');
    const mergeTargetGroupSelect = document.getElementById('mergeTargetGroupSelect');
    const btnConfirmImport = document.getElementById('btnConfirmImport');
    
    // Toast
    const toastNotification = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');

    // --- HELPER FUNCTIONS ---

    // Generate unique ID
    const generateId = () => '_' + Math.random().toString(36).substr(2, 9);

    // Save state to LocalStorage
    const saveState = () => {
        localStorage.setItem('zeit_teiler_groups', JSON.stringify(state.groups));
        localStorage.setItem('zeit_teiler_active_id', state.activeGroupId);
    };

    // Load state from LocalStorage
    const loadState = () => {
        const storedGroups = localStorage.getItem('zeit_teiler_groups');
        const storedActiveId = localStorage.getItem('zeit_teiler_active_id');
        
        if (storedGroups) {
            state.groups = JSON.parse(storedGroups);
        }
        if (storedActiveId) {
            state.activeGroupId = storedActiveId;
        } else if (state.groups.length > 0) {
            state.activeGroupId = state.groups[0].id;
        }
    };

    // Show Toast
    const showToast = (message) => {
        toastMessage.textContent = message;
        toastNotification.classList.remove('hidden');
        // Force reflow
        toastNotification.offsetHeight;
        toastNotification.classList.add('show');
        
        setTimeout(() => {
            toastNotification.classList.remove('show');
            setTimeout(() => {
                toastNotification.classList.add('hidden');
            }, 300);
        }, 3000);
    };

    // Format minutes to "Xh Ym"
    const formatMinutes = (totalMinutes) => {
        if (totalMinutes === 0) return '0m';
        
        const isNegative = totalMinutes < 0;
        const absMinutes = Math.abs(totalMinutes);
        const hours = Math.floor(absMinutes / 60);
        const mins = absMinutes % 60;
        
        let result = '';
        if (hours > 0) result += `${hours} Std. `;
        if (mins > 0 || hours === 0) result += `${mins} Min.`;
        
        return isNegative ? `-${result.trim()}` : result.trim();
    };

    // Format minutes to short "Xh Ym" for badges/compact views
    const formatMinutesShort = (totalMinutes) => {
        if (totalMinutes === 0) return '0m';
        const isNegative = totalMinutes < 0;
        const absMinutes = Math.abs(totalMinutes);
        const hours = Math.floor(absMinutes / 60);
        const mins = absMinutes % 60;
        
        let result = '';
        if (hours > 0) result += `${hours}h`;
        if (mins > 0) result += `${mins}m`;
        
        return isNegative ? `-${result}` : result;
    };

    // Get Avatar background based on name
    const getAvatarColor = (name) => {
        const gradients = [
            'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)', // Violet-Indigo
            'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)', // Cyan-Blue
            'linear-gradient(135deg, #10b981 0%, #059669 100%)', // Emerald-Green
            'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', // Amber-Orange
            'linear-gradient(135deg, #ec4899 0%, #d946ef 100%)', // Pink-Fuchsia
            'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)'  // Rose-Red
        ];
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        const index = Math.abs(hash) % gradients.length;
        return gradients[index];
    };

    // Create Avatar DOM element
    const createAvatar = (name) => {
        const avatar = document.createElement('div');
        avatar.className = 'avatar';
        avatar.style.background = getAvatarColor(name);
        avatar.textContent = name.charAt(0).toUpperCase();
        avatar.title = name;
        return avatar;
    };

    // Get active group
    const getActiveGroup = () => {
        return state.groups.find(g => g.id === state.activeGroupId) || null;
    };

    // --- ALGORITHMS (BALANCING) ---

    // Calculate individual balances
    const calculateBalances = (group) => {
        const balances = {};
        
        // Initialize
        group.members.forEach(m => {
            balances[m] = 0;
        });

        // Sum up transactions
        group.transactions.forEach(tx => {
            const provider = tx.provider;
            
            // Check if provider exists in group (might have been added/edited)
            if (balances[provider] === undefined) {
                balances[provider] = 0;
            }

            let totalDistributed = 0;
            tx.receivers.forEach(r => {
                if (balances[r.name] !== undefined) {
                    balances[r.name] -= r.minutes;
                    totalDistributed += r.minutes;
                }
            });

            // Provider gets credited the total distributed time
            balances[provider] += totalDistributed;
        });

        return balances;
    };

    // Minimize settlements (Splitwise algorithm)
    const getSettlements = (balances) => {
        const debtors = [];
        const creditors = [];

        // Separate and clean up values
        Object.keys(balances).forEach(name => {
            const bal = balances[name];
            if (bal < 0) {
                debtors.push({ name, amount: Math.abs(bal) });
            } else if (bal > 0) {
                creditors.push({ name, amount: bal });
            }
        });

        // Sort debtors ascending (descending by debt)
        debtors.sort((a, b) => b.amount - a.amount);
        // Sort creditors descending
        creditors.sort((a, b) => b.amount - a.amount);

        const settlements = [];

        let d = 0;
        let c = 0;

        while (d < debtors.length && c < creditors.length) {
            const debtor = debtors[d];
            const creditor = creditors[c];

            const settleAmount = Math.min(debtor.amount, creditor.amount);
            
            if (settleAmount > 0) {
                settlements.push({
                    from: debtor.name,
                    to: creditor.name,
                    minutes: settleAmount
                });
            }

            debtor.amount -= settleAmount;
            creditor.amount -= settleAmount;

            if (debtor.amount === 0) d++;
            if (creditor.amount === 0) c++;
        }

        return settlements;
    };

    // --- RENDER DOM ---

    const updateGroupDropdown = () => {
        groupSelect.innerHTML = '';
        
        if (state.groups.length === 0) {
            groupSelect.innerHTML = '<option value="">Keine Gruppen</option>';
            return;
        }

        state.groups.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.id;
            opt.textContent = g.name;
            opt.selected = g.id === state.activeGroupId;
            groupSelect.appendChild(opt);
        });
    };

    const renderDashboard = () => {
        const group = getActiveGroup();

        if (!group) {
            emptyState.classList.remove('hidden');
            mainContent.classList.add('hidden');
            btnShareGroup.classList.add('hidden');
            btnExport.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        mainContent.classList.remove('hidden');
        btnShareGroup.classList.remove('hidden');
        btnExport.classList.remove('hidden');

        // 1. Stats
        const totalMinutes = group.transactions.reduce((acc, tx) => acc + tx.duration, 0);
        statTotalTime.textContent = formatMinutes(totalMinutes);
        statMembersCount.textContent = group.members.length;

        // 2. Balances List
        balanceList.innerHTML = '';
        const balances = calculateBalances(group);
        
        // Find max absolute balance for percentage rendering
        let maxAbsBal = 0;
        Object.values(balances).forEach(val => {
            if (Math.abs(val) > maxAbsBal) maxAbsBal = Math.abs(val);
        });

        group.members.forEach(member => {
            const bal = balances[member] || 0;
            const item = document.createElement('div');
            item.className = 'balance-item';
            
            const info = document.createElement('div');
            info.className = 'balance-info';
            
            const memberDiv = document.createElement('div');
            memberDiv.className = 'balance-member';
            memberDiv.appendChild(createAvatar(member));
            
            const nameSpan = document.createElement('span');
            nameSpan.textContent = member;
            memberDiv.appendChild(nameSpan);
            
            const amountSpan = document.createElement('span');
            amountSpan.className = `balance-amount ${bal > 0 ? 'positive' : (bal < 0 ? 'negative' : 'zero')}`;
            amountSpan.textContent = (bal > 0 ? '+' : '') + formatMinutesShort(bal);
            
            info.appendChild(memberDiv);
            info.appendChild(amountSpan);
            
            // Bar Container
            const barContainer = document.createElement('div');
            barContainer.className = 'balance-bar-container';
            
            const bar = document.createElement('div');
            const pct = maxAbsBal > 0 ? (Math.abs(bal) / maxAbsBal) * 100 : 0;
            
            if (bal > 0) {
                bar.className = 'balance-bar positive';
                bar.style.width = `${pct}%`;
            } else if (bal < 0) {
                bar.className = 'balance-bar negative';
                bar.style.width = `${pct}%`;
            } else {
                bar.className = 'balance-bar';
                bar.style.width = '0%';
            }
            
            barContainer.appendChild(bar);
            item.appendChild(info);
            item.appendChild(barContainer);
            balanceList.appendChild(item);
        });

        // 3. Settlements List
        settlementsList.innerHTML = '';
        const settlements = getSettlements(balances);

        if (settlements.length === 0) {
            settlementsList.innerHTML = `
                <div class="no-settlements">
                    <i data-lucide="check-circle-2"></i>
                    Alles ausgeglichen! Keiner hat Zeit-Schulden.
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
        } else {
            settlements.forEach(set => {
                const item = document.createElement('div');
                item.className = 'settlement-card';
                
                const flow = document.createElement('div');
                flow.className = 'settlement-flow';
                flow.appendChild(createAvatar(set.from));
                
                const arrow = document.createElement('div');
                arrow.className = 'settlement-arrow';
                arrow.innerHTML = '<i data-lucide="arrow-right"></i>';
                flow.appendChild(arrow);
                
                flow.appendChild(createAvatar(set.to));
                
                const namesText = document.createElement('div');
                namesText.className = 'settlement-names text-sm font-medium';
                namesText.innerHTML = `<span class="font-bold">${set.from}</span> hilft <span class="font-bold">${set.to}</span>`;
                flow.appendChild(namesText);
                
                const amountBox = document.createElement('div');
                amountBox.className = 'settlement-amount-box';
                
                const timeSpan = document.createElement('span');
                timeSpan.className = 'settlement-time';
                timeSpan.textContent = formatMinutesShort(set.minutes);
                
                const labelSpan = document.createElement('span');
                labelSpan.className = 'settlement-label';
                labelSpan.textContent = 'Dauer';
                
                amountBox.appendChild(timeSpan);
                amountBox.appendChild(labelSpan);
                
                const settleBtn = document.createElement('button');
                settleBtn.className = 'btn-settle';
                settleBtn.textContent = 'Tilgen';
                settleBtn.addEventListener('click', () => handleQuickSettle(set.from, set.to, set.minutes));
                
                item.appendChild(flow);
                item.appendChild(amountBox);
                item.appendChild(settleBtn);
                
                settlementsList.appendChild(item);
            });
            if (window.lucide) window.lucide.createIcons();
        }

        // 4. Transactions List
        transactionsList.innerHTML = '';
        // Sort transactions descending by date, then by creation
        const sortedTx = [...group.transactions].sort((a, b) => {
            const dateCompare = b.date.localeCompare(a.date);
            if (dateCompare !== 0) return dateCompare;
            return b.id.localeCompare(a.id); // Tie-breaker
        });

        if (sortedTx.length === 0) {
            transactionsList.innerHTML = `
                <div class="text-center py-8 text-slate-500 text-sm">
                    Keine Aktivitäten bisher. Klicke oben auf "Aktivität buchen", um zu starten!
                </div>
            `;
        } else {
            sortedTx.forEach(tx => {
                const item = document.createElement('div');
                item.className = 'tx-item';
                
                const main = document.createElement('div');
                main.className = 'tx-main';
                main.appendChild(createAvatar(tx.provider));
                
                const details = document.createElement('div');
                details.className = 'tx-details';
                
                const titleSpan = document.createElement('span');
                titleSpan.className = 'tx-title';
                titleSpan.textContent = tx.title;
                
                // Meta info
                const metaDiv = document.createElement('div');
                metaDiv.className = 'tx-meta';
                
                const providerName = document.createElement('span');
                providerName.className = 'font-semibold text-slate-300';
                providerName.textContent = tx.provider;
                
                const actionText = document.createElement('span');
                actionText.textContent = ' half ';
                
                const receiversNames = document.createElement('span');
                receiversNames.className = 'tx-meta-receivers text-slate-300';
                
                // Build receivers string
                const rNames = tx.receivers.map(r => `${r.name} (${formatMinutesShort(r.minutes)})`);
                receiversNames.textContent = rNames.join(', ');
                
                const dotSpan = document.createElement('span');
                dotSpan.innerHTML = ' &bull; ';
                
                const dateSpan = document.createElement('span');
                dateSpan.className = 'tx-meta-date';
                
                // Format Date
                const dObj = new Date(tx.date);
                const formattedDate = isNaN(dObj.getTime()) ? tx.date : dObj.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
                dateSpan.textContent = formattedDate;
                
                metaDiv.appendChild(providerName);
                metaDiv.appendChild(actionText);
                metaDiv.appendChild(receiversNames);
                metaDiv.appendChild(dotSpan);
                metaDiv.appendChild(dateSpan);
                
                details.appendChild(titleSpan);
                details.appendChild(metaDiv);
                
                const durationBox = document.createElement('div');
                durationBox.className = 'tx-duration-box';
                
                const durationSpan = document.createElement('span');
                durationSpan.className = 'tx-duration';
                durationSpan.textContent = formatMinutesShort(tx.duration);
                
                const durationSub = document.createElement('span');
                durationSub.className = 'tx-time-sub';
                durationSub.textContent = 'Gesamt';
                
                durationBox.appendChild(durationSpan);
                durationBox.appendChild(durationSub);
                
                const actions = document.createElement('div');
                actions.className = 'tx-actions';
                
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'btn-tx-delete';
                deleteBtn.title = 'Aktivität löschen';
                deleteBtn.innerHTML = '<i data-lucide="trash-2"></i>';
                deleteBtn.addEventListener('click', () => handleDeleteTransaction(tx.id));
                
                actions.appendChild(deleteBtn);
                
                main.appendChild(details);
                item.appendChild(main);
                item.appendChild(durationBox);
                item.appendChild(actions);
                
                transactionsList.appendChild(item);
            });
            if (window.lucide) window.lucide.createIcons();
        }
    };

    // --- DIALOG MANAGEMENT ---

    const openModal = (modal) => {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    };

    const closeModal = (modal) => {
        modal.classList.add('hidden');
        document.body.style.overflow = '';
    };

    // Close all modals button handler
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const modal = btn.closest('.modal-overlay');
            closeModal(modal);
        });
    });

    // Close modal when clicking background
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                closeModal(overlay);
            }
        });
    });

    // --- GROUP CREATION & EDITING ---

    const updateGroupBadges = () => {
        membersBadgeContainer.innerHTML = '';
        state.tempMembers.forEach((m, idx) => {
            const badge = document.createElement('span');
            badge.className = 'badge';
            badge.textContent = m;
            
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-badge-delete';
            delBtn.innerHTML = '<i data-lucide="x"></i>';
            delBtn.addEventListener('click', () => {
                state.tempMembers.splice(idx, 1);
                updateGroupBadges();
            });
            
            badge.appendChild(delBtn);
            membersBadgeContainer.appendChild(badge);
        });
        if (window.lucide) window.lucide.createIcons();
    };

    btnNewGroup.addEventListener('click', () => {
        editGroupIdInput.value = '';
        groupNameInput.value = '';
        memberNameInput.value = '';
        state.tempMembers = [];
        document.getElementById('modalGroupTitle').textContent = 'Neue Gruppe erstellen';
        updateGroupBadges();
        openModal(modalGroup);
    });

    btnCreateFirstGroup.addEventListener('click', () => {
        btnNewGroup.click();
    });

    btnAddMember.addEventListener('click', () => {
        const name = memberNameInput.value.trim();
        if (!name) return;
        
        if (state.tempMembers.includes(name)) {
            showToast('Mitglied existiert bereits!');
            return;
        }
        
        state.tempMembers.push(name);
        memberNameInput.value = '';
        updateGroupBadges();
    });

    memberNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            btnAddMember.click();
        }
    });

    formGroup.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = groupNameInput.value.trim();
        
        if (!name) return;
        if (state.tempMembers.length < 2) {
            showToast('Bitte füge mindestens 2 Mitglieder hinzu!');
            return;
        }

        const id = editGroupIdInput.value || generateId();
        const existingIdx = state.groups.findIndex(g => g.id === id);

        const newGroup = {
            id,
            name,
            members: [...state.tempMembers],
            transactions: existingIdx >= 0 ? state.groups[existingIdx].transactions : []
        };

        if (existingIdx >= 0) {
            state.groups[existingIdx] = newGroup;
            showToast('Gruppe aktualisiert!');
        } else {
            state.groups.push(newGroup);
            state.activeGroupId = id;
            showToast('Gruppe erstellt!');
        }

        saveState();
        updateGroupDropdown();
        renderDashboard();
        closeModal(modalGroup);
    });

    // --- TRANSACTION CREATION & EDITING ---

    const updateSplitMembersContainer = () => {
        const group = getActiveGroup();
        if (!group) return;

        splitMembersContainer.innerHTML = '';
        
        // Calculate dynamic values for real-time updates
        const totalMin = (parseInt(txHoursInput.value) || 0) * 60 + (parseInt(txMinutesInput.value) || 0);

        group.members.forEach(member => {
            const row = document.createElement('div');
            row.className = 'split-member-row';
            
            const label = document.createElement('label');
            label.className = 'split-member-label';
            
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'split-member-checkbox';
            cb.value = member;
            cb.checked = true; // default checked
            
            label.appendChild(cb);
            label.appendChild(createAvatar(member));
            
            const nameSpan = document.createElement('span');
            nameSpan.textContent = member;
            label.appendChild(nameSpan);
            
            row.appendChild(label);
            
            // Input group for custom splits (hidden by default unless state.splitType is custom)
            const inputGroup = document.createElement('div');
            inputGroup.className = `split-member-input-group ${state.splitType === 'equal' ? 'hidden' : ''}`;
            
            const hrInput = document.createElement('input');
            hrInput.type = 'number';
            hrInput.min = '0';
            hrInput.value = '0';
            hrInput.placeholder = 'Std';
            hrInput.className = 'form-input split-h';
            
            const minInput = document.createElement('input');
            minInput.type = 'number';
            minInput.min = '0';
            minInput.max = '59';
            minInput.value = '0';
            minInput.placeholder = 'Min';
            minInput.className = 'form-input split-m';
            
            // Real-time custom sum update to total duration
            const handleCustomSplitChange = () => {
                if (state.splitType === 'custom') {
                    let totalCustomMinutes = 0;
                    document.querySelectorAll('.split-member-row').forEach(r => {
                        const h = parseInt(r.querySelector('.split-h').value) || 0;
                        const m = parseInt(r.querySelector('.split-m').value) || 0;
                        totalCustomMinutes += h * 60 + m;
                    });
                    
                    txHoursInput.value = Math.floor(totalCustomMinutes / 60);
                    txMinutesInput.value = totalCustomMinutes % 60;
                }
            };
            
            hrInput.addEventListener('input', handleCustomSplitChange);
            minInput.addEventListener('input', handleCustomSplitChange);

            inputGroup.appendChild(hrInput);
            inputGroup.appendChild(document.createTextNode(' Std '));
            inputGroup.appendChild(minInput);
            inputGroup.appendChild(document.createTextNode(' Min '));
            
            row.appendChild(inputGroup);
            splitMembersContainer.appendChild(row);
            
            // Toggle input fields when checkbox is clicked
            cb.addEventListener('change', () => {
                if (cb.checked) {
                    inputGroup.querySelectorAll('input').forEach(i => i.removeAttribute('disabled'));
                } else {
                    inputGroup.querySelectorAll('input').forEach(i => {
                        i.setAttribute('disabled', 'true');
                        i.value = '0';
                    });
                    handleCustomSplitChange();
                }
            });
        });
    };

    // Toggle split mode buttons
    splitTypeEqual.addEventListener('click', () => {
        state.splitType = 'equal';
        splitTypeEqual.classList.add('active');
        splitTypeCustom.classList.remove('active');
        
        // Hide inputs, make checkboxes active
        document.querySelectorAll('.split-member-input-group').forEach(el => el.classList.add('hidden'));
        txHoursInput.removeAttribute('readonly');
        txMinutesInput.removeAttribute('readonly');
    });

    splitTypeCustom.addEventListener('click', () => {
        state.splitType = 'custom';
        splitTypeCustom.classList.add('active');
        splitTypeEqual.classList.remove('active');
        
        // Show inputs, make total duration readonly (since it's computed as sum of custom shares)
        document.querySelectorAll('.split-member-input-group').forEach(el => el.classList.remove('hidden'));
        txHoursInput.setAttribute('readonly', 'true');
        txMinutesInput.setAttribute('readonly', 'true');
        
        // Reset custom values to match equal split initially
        const totalMinutes = (parseInt(txHoursInput.value) || 0) * 60 + (parseInt(txMinutesInput.value) || 0);
        const checkedRows = document.querySelectorAll('.split-member-row');
        const checkedCount = Array.from(checkedRows).filter(r => r.querySelector('.split-member-checkbox').checked).length;
        
        if (checkedCount > 0) {
            const share = Math.floor(totalMinutes / checkedCount);
            let remainder = totalMinutes % checkedCount;
            
            checkedRows.forEach(row => {
                const cb = row.querySelector('.split-member-checkbox');
                const hInput = row.querySelector('.split-h');
                const mInput = row.querySelector('.split-m');
                
                if (cb.checked) {
                    const currentShare = share + (remainder > 0 ? 1 : 0);
                    if (remainder > 0) remainder--;
                    
                    hInput.value = Math.floor(currentShare / 60);
                    mInput.value = currentShare % 60;
                } else {
                    hInput.value = '0';
                    mInput.value = '0';
                }
            });
        }
    });

    btnNewTransaction.addEventListener('click', () => {
        const group = getActiveGroup();
        if (!group) return;

        editTransactionIdInput.value = '';
        txTitleInput.value = '';
        txDateInput.value = new Date().toISOString().split('T')[0];
        txHoursInput.value = '1';
        txMinutesInput.value = '0';
        
        // Populate providers select
        txProviderSelect.innerHTML = '';
        group.members.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            txProviderSelect.appendChild(opt);
        });

        state.splitType = 'equal';
        splitTypeEqual.classList.add('active');
        splitTypeCustom.classList.remove('active');
        txHoursInput.removeAttribute('readonly');
        txMinutesInput.removeAttribute('readonly');

        updateSplitMembersContainer();
        openModal(modalTransaction);
    });

    const handleQuickSettle = (from, to, minutes) => {
        const group = getActiveGroup();
        if (!group) return;

        editTransactionIdInput.value = '';
        txTitleInput.value = 'Zeitausgleich';
        txDateInput.value = new Date().toISOString().split('T')[0];
        txHoursInput.value = Math.floor(minutes / 60);
        txMinutesInput.value = minutes % 60;

        // Populate provider selection with the debtor
        txProviderSelect.innerHTML = '';
        group.members.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            opt.selected = m === from;
            txProviderSelect.appendChild(opt);
        });

        // Set up receivers checklist: only the creditor checked, custom mode deactivated
        state.splitType = 'equal';
        splitTypeEqual.classList.add('active');
        splitTypeCustom.classList.remove('active');
        txHoursInput.removeAttribute('readonly');
        txMinutesInput.removeAttribute('readonly');

        updateSplitMembersContainer();

        // Check only the receiver/creditor
        document.querySelectorAll('.split-member-row').forEach(row => {
            const cb = row.querySelector('.split-member-checkbox');
            cb.checked = cb.value === to;
        });

        openModal(modalTransaction);
    };

    const handleDeleteTransaction = (id) => {
        const group = getActiveGroup();
        if (!group) return;

        if (confirm('Möchtest du diese Aktivität wirklich löschen?')) {
            group.transactions = group.transactions.filter(t => t.id !== id);
            saveState();
            renderDashboard();
            showToast('Aktivität gelöscht.');
        }
    };

    formTransaction.addEventListener('submit', (e) => {
        e.preventDefault();
        const group = getActiveGroup();
        if (!group) return;

        const title = txTitleInput.value.trim();
        const date = txDateInput.value;
        const hours = parseInt(txHoursInput.value) || 0;
        const minutes = parseInt(txMinutesInput.value) || 0;
        const provider = txProviderSelect.value;
        const totalMinutes = hours * 60 + minutes;

        if (!title) return;
        if (totalMinutes <= 0) {
            showToast('Die Dauer muss größer als 0 sein!');
            return;
        }

        const checkedRows = Array.from(document.querySelectorAll('.split-member-row'))
            .filter(r => r.querySelector('.split-member-checkbox').checked);
            
        if (checkedRows.length === 0) {
            showToast('Bitte wähle mindestens einen Empfänger aus!');
            return;
        }

        let receivers = [];

        if (state.splitType === 'equal') {
            const share = Math.floor(totalMinutes / checkedRows.length);
            let remainder = totalMinutes % checkedRows.length;

            checkedRows.forEach(r => {
                const name = r.querySelector('.split-member-checkbox').value;
                const mShare = share + (remainder > 0 ? 1 : 0);
                if (remainder > 0) remainder--;
                
                receivers.push({ name, minutes: mShare });
            });
        } else { // Custom Split
            let customSum = 0;
            let validationFailed = false;

            checkedRows.forEach(r => {
                const name = r.querySelector('.split-member-checkbox').value;
                const h = parseInt(r.querySelector('.split-h').value) || 0;
                const m = parseInt(r.querySelector('.split-m').value) || 0;
                const mTotal = h * 60 + m;
                
                if (mTotal <= 0) {
                    validationFailed = true;
                }
                
                customSum += mTotal;
                receivers.push({ name, minutes: mTotal });
            });

            if (validationFailed) {
                showToast('Jeder ausgewählte Empfänger muss eine Zeit > 0 erhalten!');
                return;
            }

            if (customSum !== totalMinutes) {
                showToast(`Die Summe der einzelnen Zeiten (${formatMinutesShort(customSum)}) entspricht nicht der Gesamtdauer (${formatMinutesShort(totalMinutes)})!`);
                return;
            }
        }

        const id = editTransactionIdInput.value || generateId();
        const newTx = {
            id,
            title,
            date,
            duration: totalMinutes,
            provider,
            splitType: state.splitType,
            receivers
        };

        const existingIdx = group.transactions.findIndex(t => t.id === id);
        if (existingIdx >= 0) {
            group.transactions[existingIdx] = newTx;
            showToast('Aktivität aktualisiert!');
        } else {
            group.transactions.push(newTx);
            showToast('Aktivität hinzugefügt!');
        }

        saveState();
        renderDashboard();
        closeModal(modalTransaction);
    });

    // --- SHARING FUNCTIONALITY ---

    const getGroupShareURL = (group) => {
        const urlBase = window.location.origin + window.location.pathname;
        const jsonStr = JSON.stringify(group);
        const compressed = LZString.compressToEncodedURIComponent(jsonStr);
        return `${urlBase}#group=${compressed}`;
    };

    btnShareGroup.addEventListener('click', () => {
        const group = getActiveGroup();
        if (!group) return;

        const shareUrl = getGroupShareURL(group);
        shareLinkInput.value = shareUrl;

        // Generate QR code with Qrious
        try {
            new QRious({
                element: document.getElementById('shareQRCode'),
                value: shareUrl,
                size: 200,
                background: '#ffffff',
                foreground: '#090d16',
                level: 'L' // low error correction for smaller code size
            });
        } catch(e) {
            console.error('QR Code generation failed', e);
        }

        openModal(modalShare);
    });

    btnCopyShareLink.addEventListener('click', () => {
        shareLinkInput.select();
        shareLinkInput.setSelectionRange(0, 99999); // For mobile devices
        
        navigator.clipboard.writeText(shareLinkInput.value)
            .then(() => {
                showToast('Link in Zwischenablage kopiert!');
            })
            .catch(() => {
                showToast('Kopieren fehlgeschlagen. Bitte manuell kopieren.');
            });
    });

    // --- JSON FILE EXPORT / IMPORT ---

    btnExport.addEventListener('click', () => {
        const group = getActiveGroup();
        if (!group) return;

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(group, null, 2));
        const downloadAnchor = document.createElement('a');
        
        // Format filename: zeitteiler-group-name.json
        const filename = `zeitteiler-${group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
        
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", filename);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('Export abgeschlossen.');
    });

    btnImport.addEventListener('click', () => {
        fileImportInput.click();
    });

    fileImportInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedGroup = JSON.parse(event.target.result);
                
                // Simple validation
                if (!importedGroup.name || !Array.isArray(importedGroup.members) || !Array.isArray(importedGroup.transactions)) {
                    throw new Error("Invalid structure");
                }
                
                triggerImportModal(importedGroup);
            } catch (err) {
                showToast('Fehler: Ungültiges Dateiformat.');
                console.error(err);
            }
        };
        reader.readAsText(file);
        // Clear input so same file can be selected again
        fileImportInput.value = '';
    });

    // Handle Link-based imports (detect on load or hash change)
    const checkURLHash = () => {
        const hash = window.location.hash;
        if (hash.startsWith('#group=')) {
            const data = hash.split('#group=')[1];
            try {
                const decompressed = LZString.decompressFromEncodedURIComponent(data);
                if (decompressed) {
                    const importedGroup = JSON.parse(decompressed);
                    if (importedGroup.name && Array.isArray(importedGroup.members) && Array.isArray(importedGroup.transactions)) {
                        triggerImportModal(importedGroup);
                    }
                }
            } catch(e) {
                console.error('Error parsing group from URL hash', e);
                showToast('Fehler beim Laden des Teilungs-Links.');
            }
            // Clear hash so it doesn't trigger again on reload
            window.history.replaceState(null, null, window.location.pathname);
        }
    };

    const triggerImportModal = (group) => {
        state.pendingImportGroup = group;
        importGroupNameText.textContent = `Gruppe: "${group.name}"`;
        
        // Find if we have existing groups with same name or similar members
        mergeTargetGroupSelect.innerHTML = '';
        const matchingGroups = state.groups.filter(g => g.name.toLowerCase() === group.name.toLowerCase());
        
        if (state.groups.length > 0) {
            state.groups.forEach(g => {
                const opt = document.createElement('option');
                opt.value = g.id;
                opt.textContent = g.name;
                opt.selected = matchingGroups.some(mg => mg.id === g.id);
                mergeTargetGroupSelect.appendChild(opt);
            });
            importOptionMerge.classList.remove('hidden');
        } else {
            // No groups exist, so only import new is possible
            importOptionMerge.classList.add('hidden');
            importOptionNew.click();
        }

        // Auto select option
        if (matchingGroups.length > 0) {
            importOptionMerge.click();
        } else {
            importOptionNew.click();
        }

        openModal(modalImportMerge);
    };

    // Toggle Import Options inside Modal
    importOptionNew.addEventListener('click', () => {
        importOptionNew.classList.add('active');
        importOptionMerge.classList.remove('active');
        mergeTargetGroupSelect.setAttribute('disabled', 'true');
    });

    importOptionMerge.addEventListener('click', () => {
        if (state.groups.length === 0) return;
        importOptionMerge.classList.add('active');
        importOptionNew.classList.remove('active');
        mergeTargetGroupSelect.removeAttribute('disabled');
    });

    btnConfirmImport.addEventListener('click', () => {
        const imported = state.pendingImportGroup;
        if (!imported) return;

        const isNew = importOptionNew.classList.contains('active');

        if (isNew) {
            // Check if group ID exists, if so generate a new one to avoid overwriting
            const idExists = state.groups.some(g => g.id === imported.id);
            if (idExists) {
                imported.id = generateId();
            }
            state.groups.push(imported);
            state.activeGroupId = imported.id;
            showToast(`Gruppe "${imported.name}" erfolgreich importiert!`);
        } else {
            // Merge
            const targetId = mergeTargetGroupSelect.value;
            const targetGroup = state.groups.find(g => g.id === targetId);
            
            if (targetGroup) {
                // 1. Merge members (add missing ones)
                imported.members.forEach(m => {
                    if (!targetGroup.members.includes(m)) {
                        targetGroup.members.push(m);
                    }
                });

                // 2. Merge transactions (avoid duplicate transaction IDs)
                imported.transactions.forEach(t => {
                    const txExists = targetGroup.transactions.some(tx => tx.id === t.id);
                    if (!txExists) {
                        targetGroup.transactions.push(t);
                    }
                });
                
                state.activeGroupId = targetGroup.id;
                showToast(`Daten erfolgreich in "${targetGroup.name}" zusammengeführt!`);
            }
        }

        saveState();
        updateGroupDropdown();
        renderDashboard();
        closeModal(modalImportMerge);
        state.pendingImportGroup = null;
    });

    // --- MAIN INITIALIZATION & LISTENERS ---

    // Group Selection Change
    groupSelect.addEventListener('change', () => {
        state.activeGroupId = groupSelect.value;
        saveState();
        renderDashboard();
    });

    // Initial load
    loadState();
    updateGroupDropdown();
    renderDashboard();
    
    // Check if there is data in the URL hash
    checkURLHash();
    
    // Watch for hash changes in real-time
    window.addEventListener('hashchange', checkURLHash);
});
