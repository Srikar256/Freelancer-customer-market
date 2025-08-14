module freelance::marketplace {
    use std::signer;
    use std::option;
    use std::vector;
    use std::string;

    use aptos_framework::coin;
    use aptos_framework::aptos_coin::AptosCoin;

    // ---- Errors
    const E_NOT_CLIENT: u64 = 1;
    const E_NOT_FREELANCER: u64 = 2;
    const E_INVALID_MILESTONE: u64 = 3;
    const E_BAD_STATE: u64 = 4;
    const E_NO_FREELANCER_YET: u64 = 5;

    // ---- Milestone status
    const MS_PENDING: u8 = 0;
    const MS_FUNDED: u8 = 1;
    const MS_SUBMITTED: u8 = 2;
    const MS_APPROVED: u8 = 3;
    const MS_DISPUTED: u8 = 4;
    const MS_RESOLVED: u8 = 5;

    // ---- Event codes (used with emit_noop)
    const EVENT_CREATED: u8 = 1;
    const EVENT_FUNDED: u8 = 2;
    const EVENT_SUBMITTED: u8 = 3;
    const EVENT_APPROVED: u8 = 4;
    const EVENT_DISPUTED: u8 = 5;
    const EVENT_RESOLVED: u8 = 6;

    struct Milestone has store, drop {
        amount: u64,
        status: u8,
        submission_uri: string::String,
    }

    struct Project has key, store {
        client: address,
        freelancer: option::Option<address>,
        arbiter: address,
        title: string::String,
        milestones: vector<Milestone>,
        next_index: u64,
    }

    struct EscrowStore has key {
        coin: coin::Coin<AptosCoin>,
    }

    struct ProjectStore has key { project: Project }

    // ---- Helpers
    fun must_client(p: &Project, addr: address) { assert!(p.client == addr, E_NOT_CLIENT); }

    fun must_freelancer(p: &Project, addr: address) {
        assert!(option::is_some(&p.freelancer), E_NO_FREELANCER_YET);
        let f = *option::borrow(&p.freelancer);
        assert!(f == addr, E_NOT_FREELANCER);
    }

    fun emit_noop(_kind: u8, _index: u64, _uri: &string::String, _amount: u64) { }

    // ---- Entry functions

    /// Client creates a project with milestones
    public entry fun create_project(
        client: &signer,
        title: string::String,
        arbiter: address,
        milestone_amounts: vector<u64>,
    ) {
        let addr = signer::address_of(client);
        assert!(!exists<ProjectStore>(addr), E_BAD_STATE);

        let ms = vector::empty<Milestone>();
        let i = 0;
        while (i < vector::length(&milestone_amounts)) {
            let amt = *vector::borrow(&milestone_amounts, i);
            vector::push_back(&mut ms, Milestone {
                amount: amt,
                status: MS_PENDING,
                submission_uri: string::utf8(b"")
            });
            i = i + 1;
        };

        let proj = Project {
            client: addr,
            freelancer: option::none<address>(),
            arbiter,
            title,
            milestones: ms,
            next_index: 0,
        };
        move_to(client, ProjectStore { project: proj });

        let zero = coin::zero<AptosCoin>();
        move_to(client, EscrowStore { coin: zero });

        emit_noop(EVENT_CREATED, 0, &string::utf8(b""), 0);
    }

    /// Helper for CLI-friendly milestone creation
        public entry fun create_project_with_milestones(
        client: &signer,
        title: string::String,
        arbiter: address,
        milestone1_amount: u64,
        milestone2_amount: u64,
    ) {
        let milestone_amounts = vector::empty<u64>();
        vector::push_back(&mut milestone_amounts, milestone1_amount);
        vector::push_back(&mut milestone_amounts, milestone2_amount);
        create_project(client, title, arbiter, milestone_amounts);
    }
    public entry fun accept_freelancer(client: &signer, freelancer: address) acquires ProjectStore {
        let addr = signer::address_of(client);
        let store = borrow_global_mut<ProjectStore>(addr);
        let p = &mut store.project;
        must_client(p, addr);
        p.freelancer = option::some<address>(freelancer);
    }

    public entry fun fund_current_milestone(client: &signer) acquires ProjectStore, EscrowStore {
        let addr = signer::address_of(client);
        let store = borrow_global_mut<ProjectStore>(addr);
        let p = &mut store.project;
        must_client(p, addr);

        let idx = p.next_index;
        assert!(idx < vector::length(&p.milestones), E_INVALID_MILESTONE);
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_PENDING, E_BAD_STATE);

        let payment = coin::withdraw<AptosCoin>(client, m.amount);
        let esc = borrow_global_mut<EscrowStore>(addr);
        coin::merge(&mut esc.coin, payment);

        m.status = MS_FUNDED;
        emit_noop(EVENT_FUNDED, idx, &m.submission_uri, m.amount);
    }

    public entry fun submit_work(
        freelancer: &signer,
        client_addr: address,
        uri: string::String
    ) acquires ProjectStore {
        let store = borrow_global_mut<ProjectStore>(client_addr);
        let p = &mut store.project;
        must_freelancer(p, signer::address_of(freelancer));

        let idx = p.next_index;
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_FUNDED, E_BAD_STATE);

        m.submission_uri = uri;
        m.status = MS_SUBMITTED;
        emit_noop(EVENT_SUBMITTED, idx, &m.submission_uri, m.amount);
    }

    public entry fun approve_milestone(client: &signer) acquires ProjectStore, EscrowStore {
        let addr = signer::address_of(client);
        let store = borrow_global_mut<ProjectStore>(addr);
        let p = &mut store.project;
        must_client(p, addr);
        assert!(option::is_some(&p.freelancer), E_NO_FREELANCER_YET);
        let freelancer_addr = *option::borrow(&p.freelancer);

        let idx = p.next_index;
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_SUBMITTED, E_BAD_STATE);

        let esc = borrow_global_mut<EscrowStore>(addr);
        let payout = coin::extract(&mut esc.coin, m.amount);
        coin::deposit<AptosCoin>(freelancer_addr, payout);

        m.status = MS_APPROVED;
        p.next_index = idx + 1;
        emit_noop(EVENT_APPROVED, idx, &m.submission_uri, m.amount);
    }

    public entry fun raise_dispute_by_client(client: &signer) acquires ProjectStore {
        let addr = signer::address_of(client);
        let store = borrow_global_mut<ProjectStore>(addr);
        let p = &mut store.project;
        must_client(p, addr);

        let idx = p.next_index;
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_FUNDED || m.status == MS_SUBMITTED, E_BAD_STATE);

        m.status = MS_DISPUTED;
        emit_noop(EVENT_DISPUTED, idx, &m.submission_uri, m.amount);
    }

    public entry fun raise_dispute_by_freelancer(
        freelancer: &signer,
        client_addr: address
    ) acquires ProjectStore {
        let store = borrow_global_mut<ProjectStore>(client_addr);
        let p = &mut store.project;
        must_freelancer(p, signer::address_of(freelancer));

        let idx = p.next_index;
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_FUNDED || m.status == MS_SUBMITTED, E_BAD_STATE);

        m.status = MS_DISPUTED;
        emit_noop(EVENT_DISPUTED, idx, &m.submission_uri, m.amount);
    }

    public entry fun resolve_dispute(
        arb: &signer,
        client_addr: address,
        to_freelancer: u64
    ) acquires ProjectStore, EscrowStore {
        let store = borrow_global_mut<ProjectStore>(client_addr);
        let p = &mut store.project;

        assert!(signer::address_of(arb) == p.arbiter, E_BAD_STATE);
        assert!(option::is_some(&p.freelancer), E_NO_FREELANCER_YET);
        let freelancer_addr = *option::borrow(&p.freelancer);

        let idx = p.next_index;
        let m = vector::borrow_mut(&mut p.milestones, idx);
        assert!(m.status == MS_DISPUTED, E_BAD_STATE);
        assert!(to_freelancer <= m.amount, E_BAD_STATE);

        let esc = borrow_global_mut<EscrowStore>(client_addr);
        let remainder = m.amount - to_freelancer;

        if (to_freelancer > 0) {
            let to_f = coin::extract(&mut esc.coin, to_freelancer);
            coin::deposit<AptosCoin>(freelancer_addr, to_f);
        };

        if (remainder > 0) {
            let rem = coin::extract(&mut esc.coin, remainder);
            coin::deposit<AptosCoin>(client_addr, rem);
        };

        m.status = MS_RESOLVED;
        p.next_index = idx + 1;
        emit_noop(EVENT_RESOLVED, idx, &m.submission_uri, to_freelancer);
    }
}
