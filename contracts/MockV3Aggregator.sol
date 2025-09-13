// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockV3Aggregator
 * @dev 模拟Chainlink价格预言机，用于本地测试
 */
contract MockV3Aggregator is AggregatorV3Interface, Ownable {
    uint8 public override decimals;
    string public override description;
    uint256 public override version = 1;
    
    struct RoundData {
        int256 answer;
        uint256 timestamp;
        uint256 startedAt;
    }
    
    mapping(uint80 => RoundData) public rounds;
    uint80 public latestRoundId;
    
    event AnswerUpdated(int256 indexed current, uint256 indexed roundId, uint256 updatedAt);
    event NewRound(uint256 indexed roundId, address indexed startedBy, uint256 startedAt);
    
    constructor(uint8 _decimals, int256 _initialAnswer) Ownable(msg.sender) {
        decimals = _decimals;
        description = "Mock ETH/USD Price Feed";
        updateAnswer(_initialAnswer);
    }
    
    function updateAnswer(int256 _answer) public onlyOwner {
        latestRoundId++;
        rounds[latestRoundId] = RoundData({
            answer: _answer,
            timestamp: block.timestamp,
            startedAt: block.timestamp
        });
        
        emit AnswerUpdated(_answer, latestRoundId, block.timestamp);
        emit NewRound(latestRoundId, msg.sender, block.timestamp);
    }
    
    function latestRoundData()
        external
        view
        override
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        RoundData memory round = rounds[latestRoundId];
        return (
            latestRoundId,
            round.answer,
            round.startedAt,
            round.timestamp,
            latestRoundId
        );
    }
    
    function getRoundData(uint80 _roundId)
        external
        view
        override
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        require(_roundId <= latestRoundId, "Round not found");
        RoundData memory round = rounds[_roundId];
        return (
            _roundId,
            round.answer,
            round.startedAt,
            round.timestamp,
            _roundId
        );
    }
    
    // 便于测试的辅助函数
    function updateAnswerWithTimestamp(int256 _answer, uint256 _timestamp) external onlyOwner {
        latestRoundId++;
        rounds[latestRoundId] = RoundData({
            answer: _answer,
            timestamp: _timestamp,
            startedAt: _timestamp
        });
        
        emit AnswerUpdated(_answer, latestRoundId, _timestamp);
        emit NewRound(latestRoundId, msg.sender, _timestamp);
    }
    
    function getLatestAnswer() external view returns (int256) {
        return rounds[latestRoundId].answer;
    }
    
    function getLatestTimestamp() external view returns (uint256) {
        return rounds[latestRoundId].timestamp;
    }
}