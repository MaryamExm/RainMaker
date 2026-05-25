// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RainMaker {
    address public owner;
    uint256 public dropAmount;
    uint256 public totalDropped;
    uint256 public poolBalance;

    mapping(address => uint256) public lastRain;
    mapping(address => uint256) public totalReceived;
    address[] public recipients;

    event Rained(address indexed to, uint256 amount);

    constructor() { owner = msg.sender; dropAmount = 0.001 ether; }

    function deposit() external payable { poolBalance += msg.value; }

    function rain() external {
        require(block.timestamp >= lastRain[msg.sender] + 1 hours, "Wait 1h between rains");
        require(poolBalance >= dropAmount, "Pool empty");
        lastRain[msg.sender] = block.timestamp;
        if (totalReceived[msg.sender] == 0) recipients.push(msg.sender);
        totalReceived[msg.sender] += dropAmount;
        poolBalance -= dropAmount;
        totalDropped += dropAmount;
        payable(msg.sender).transfer(dropAmount);
        emit Rained(msg.sender, dropAmount);
    }

    function setDropAmount(uint256 amount) external {
        require(msg.sender == owner, "Not owner");
        dropAmount = amount;
    }

    function getRecipients() external view returns (address[] memory) { return recipients; }
    function canRain(address who) external view returns (bool) { return block.timestamp >= lastRain[who] + 1 hours; }
}
