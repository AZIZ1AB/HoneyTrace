
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract HoneyTrace {

    address public admin;

    enum Role {
        None,
        Admin,
        Beekeeper,
        Processor,
        Distributor,
        Retailer
    }

    enum Stage {
        Harvested,
        Extracted,
        Processed,
        Packaged,
        Shipped,
        Received,
        RetailReady
    }

    struct Stakeholder {
        string name;
        Role role;
        bool registered;
    }

    struct History {
        Stage stage;
        string details;
        address actor;
        uint256 timestamp;
    }

    struct HoneyBatch {
        uint256 id;
        string apiaryLocation;
        string floralOrigin;
        uint256 harvestDate;
        uint256 quantity;
        address beekeeper;
        address custodian;
        Stage currentStage;
        bool exists;
        History[] history;
    }

    uint256 private nextBatchId = 1;

    mapping(address => Stakeholder) public stakeholders;
    mapping(uint256 => HoneyBatch) private batches;

    event StakeholderRegistered(
        address indexed wallet,
        Role role,
        string name
    );

    event BatchCreated(
        uint256 indexed batchId,
        address indexed beekeeper
    );

    event StageUpdated(
        uint256 indexed batchId,
        Stage stage,
        address indexed actor
    );

    event CustodyTransferred(
        uint256 indexed batchId,
        address indexed previousCustodian,
        address indexed newCustodian
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Admin only");
        _;
    }

    modifier onlyRole(Role _role) {
        require(
            stakeholders[msg.sender].registered &&
            stakeholders[msg.sender].role == _role,
            "Unauthorized role"
        );
        _;
    }

    modifier batchExists(uint256 _id) {
        require(batches[_id].exists, "Batch does not exist");
        _;
    }

    constructor() {
        admin = msg.sender;

        stakeholders[msg.sender] = Stakeholder(
            "System Admin",
            Role.Admin,
            true
        );
    }

    // Register supply chain participants
    function registerStakeholder(
        address _wallet,
        string memory _name,
        Role _role
    ) external onlyAdmin {
        require(_wallet != address(0), "Invalid wallet");
        require(bytes(_name).length > 0, "Name required");
        require(_role != Role.None && _role != Role.Admin, "Invalid role");
        require(!stakeholders[_wallet].registered, "Already registered");

        stakeholders[_wallet] = Stakeholder(
            _name,
            _role,
            true
        );

        emit StakeholderRegistered(_wallet, _role, _name);
    }

    // Register a new honey batch
    function createBatch(
        string memory _location,
        string memory _origin,
        uint256 _harvestDate,
        uint256 _quantity
    ) external onlyRole(Role.Beekeeper) returns (uint256) {

        require(bytes(_location).length > 0, "Location required");
        require(bytes(_origin).length > 0, "Origin required");
        require(_harvestDate > 0, "Invalid harvest date");
        require(_harvestDate <= block.timestamp, "Future harvest date");
        require(_quantity > 0, "Invalid quantity");

        uint256 id = nextBatchId++;

        HoneyBatch storage batch = batches[id];

        batch.id = id;
        batch.apiaryLocation = _location;
        batch.floralOrigin = _origin;
        batch.harvestDate = _harvestDate;
        batch.quantity = _quantity;
        batch.beekeeper = msg.sender;
        batch.custodian = msg.sender;
        batch.currentStage = Stage.Harvested;
        batch.exists = true;

        batch.history.push(
            History(
                Stage.Harvested,
                "Honey harvested",
                msg.sender,
                block.timestamp
            )
        );

        emit BatchCreated(id, msg.sender);
        emit StageUpdated(id, Stage.Harvested, msg.sender);

        return id;
    }

    // Record a supply chain operation
    function recordStage(
        uint256 _id,
        Stage _stage,
        string memory _details
    ) external batchExists(_id) {

        HoneyBatch storage batch = batches[_id];

        require(batch.custodian == msg.sender, "Not current custodian");
        require(bytes(_details).length > 0, "Details required");
        require(
    uint256(_stage) == uint256(batch.currentStage) + 1,
    "Stages must be sequential"
);

        Role role = stakeholders[msg.sender].role;

        bool authorized =
            (_stage == Stage.Extracted ||
             _stage == Stage.Processed ||
             _stage == Stage.Packaged) &&
             role == Role.Processor
            ||
            (_stage == Stage.Shipped ||
             _stage == Stage.Received) &&
             role == Role.Distributor
            ||
            _stage == Stage.RetailReady &&
             role == Role.Retailer;

        require(authorized, "Role cannot perform this stage");

        batch.currentStage = _stage;

        batch.history.push(
            History(
                _stage,
                _details,
                msg.sender,
                block.timestamp
            )
        );

        emit StageUpdated(_id, _stage, msg.sender);
    }

    // Transfer custody to another registered participant
    
function transferCustody(uint256 _id, address _newCustodian)
    external batchExists(_id)
{
    HoneyBatch storage batch = batches[_id];

    require(batch.custodian == msg.sender, "Not current custodian");
    require(_newCustodian != address(0), "Invalid address");
    require(stakeholders[_newCustodian].registered, "Not registered");
    require(_newCustodian != msg.sender, "Same custodian");

    // Determine which role must receive custody
    Role expectedRole;

    if (batch.currentStage == Stage.Harvested) {
        expectedRole = Role.Processor;
    } 
    else if (batch.currentStage == Stage.Packaged) {
        expectedRole = Role.Distributor;
    } 
    else if (batch.currentStage == Stage.Received) {
        expectedRole = Role.Retailer;
    } 
    else {
        revert("Transfer not allowed at this stage");
    }

    require(
        stakeholders[_newCustodian].role == expectedRole,
        "Incorrect recipient role"
    );

    address previous = msg.sender;
    batch.custodian = _newCustodian;

    batch.history.push(History(
        batch.currentStage,
        "Custody transferred",
        msg.sender,
        block.timestamp
    ));

    emit CustodyTransferred(_id, previous, _newCustodian);
}


    // Public batch information
    function getBatch(
        uint256 _id
    ) external view batchExists(_id) returns (
        uint256,
        string memory,
        string memory,
        uint256,
        uint256,
        address,
        address,
        Stage
    ) {

        HoneyBatch storage b = batches[_id];

        return (
            b.id,
            b.apiaryLocation,
            b.floralOrigin,
            b.harvestDate,
            b.quantity,
            b.beekeeper,
            b.custodian,
            b.currentStage
        );
    }

    // Retrieve complete traceability history
    function getHistory(
        uint256 _id
    ) external view batchExists(_id) returns (History[] memory) {

        return batches[_id].history;
    }

    // Stakeholder information
    function getStakeholder(
        address _wallet
    ) external view returns (
        string memory,
        Role,
        bool
    ) {

        Stakeholder memory s = stakeholders[_wallet];

        return (s.name, s.role, s.registered);
    }

    function getTotalBatches() external view returns (uint256) {
        return nextBatchId - 1;
    }
}
