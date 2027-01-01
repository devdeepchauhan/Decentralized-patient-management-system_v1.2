// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

/// Fictional summaries only. No private document reference, participant address,
/// signature or user-provided string is accepted by publish().
contract PublicReports {
    address public immutable publisher;

    struct Summary {
        bytes32 id;
        uint8 diagnosis;
        uint8 prescription;
        uint8 treatment;
    }
    mapping(bytes32 => Summary) private reports;
    bytes32[] private ids;

    event Published(bytes32 indexed id);

    constructor(address relayer) {
        require(relayer != address(0), "Missing relayer");
        publisher = relayer;
    }

    // A deployed version fixes the meaning of each code for all readers.
    function catalog() external pure returns (string[5] memory, string[5] memory, string[5] memory) {
        return (
            ["Seasonal allergies", "Common cold", "Mild sprain", "Skin irritation", "Routine checkup"],
            ["None", "Antihistamine", "Pain relief", "Topical care", "Other"],
            ["Observation", "Follow-up visit", "Physical therapy", "Supportive care", "Referral"]
        );
    }

    function publish(bytes32 id, uint8 diagnosis, uint8 prescription, uint8 treatment) external {
        require(msg.sender == publisher, "Only relayer");
        require(id != bytes32(0) && reports[id].id == bytes32(0), "Invalid or duplicate ID");
        require(diagnosis < 5 && prescription < 5 && treatment < 5, "Unknown category");
        reports[id] = Summary(id, diagnosis, prescription, treatment);
        ids.push(id);
        emit Published(id);
    }

    function read(bytes32 id) external view returns (Summary memory) {
        return reports[id]; // A zero id means no such publication.
    }

    function latest(uint256 offset, uint256 limit) external view returns (uint256 total, Summary[] memory page) {
        require(limit > 0 && limit <= 20, "Invalid page size");
        total = ids.length;
        uint256 size = offset >= total ? 0 : total - offset;
        if (size > limit) size = limit;
        page = new Summary[](size);
        for (uint256 i; i < size; ++i) {
            page[i] = reports[ids[total - offset - i - 1]];
        }
    }
}
